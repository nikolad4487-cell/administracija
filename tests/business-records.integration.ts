import {test} from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';import postgres from 'postgres';
const raw=process.env.TEST_DATABASE_URL;if(!raw||!['localhost','127.0.0.1'].includes(new URL(raw).hostname)||!new URL(raw).pathname.endsWith('_test'))throw Error('Local *_test database required');const sql=postgres(raw,{max:1,onnotice:()=>{}});
test('native records enforce tenant, module, role, immutable posting and stock invariants',async t=>{try{await sql.begin(async tx=>{
 const user=randomUUID(),other=randomUUID(),org=randomUUID(),orgB=randomUUID(),project=randomUUID(),projectB=randomUUID(),role=randomUUID(),roleB=randomUUID();
 await tx`insert into adminpoint.profiles(id,display_name) values(${user},'Native A'),(${other},'Native B')`;await tx`insert into adminpoint.organizations(id,name) values(${org},'Native A'),(${orgB},'Native B')`;await tx`insert into adminpoint.projects(id,organization_id,name) values(${project},${org},'A'),(${projectB},${orgB},'B')`;
 await tx`insert into adminpoint.roles(id,organization_id,project_id,name) values(${role},${org},${project},'Manager'),(${roleB},${orgB},${projectB},'Reader')`;
 await tx`insert into adminpoint.role_permissions values(${org},${project},${role},'project.read'),(${org},${project},${role},'project.manage'),(${orgB},${projectB},${roleB},'project.read')`;
 await tx`insert into adminpoint.memberships values(${org},${project},${user},${role},true),(${orgB},${projectB},${other},${roleB},true)`;
 for(const mod of ['clients','catalog','inventory','finance','accounting','invoices','access','tasks'])await tx`insert into adminpoint.enabled_modules values(${org},${project},${mod},true),(${orgB},${projectB},${mod},true)`;
 const actor=async(id=user)=>{await tx`reset role`;await tx`select set_config('adminpoint.user_id',${id},true)`;await tx`set local role adminpoint_user`;};await actor();
 const insert=async(module:string,resource:string,data:object)=>{const [r]=await tx`insert into adminpoint.business_records(organization_id,project_id,module_code,resource,data,created_by) values(${org},${project},${module},${resource},${tx.json(data)},${user}) returning id`;return r.id;};
 const contact=await insert('clients','contacts',{name:'Synthetic client'});
 await t.test('foreign organization cannot read, update or insert against tenant A',async()=>{await actor(other);assert.equal((await tx`select * from adminpoint.business_records where id=${contact}`).length,0);assert.equal((await tx`update adminpoint.business_records set data='{}' where id=${contact} returning id`).length,0);await assert.rejects(tx.savepoint(async()=>{await insert('clients','contacts',{name:'forged'});}),{code:'42501'});await actor();});
 await t.test('module read requires a specific grant for non-manager roles',async()=>{await actor(other);assert.equal((await tx`select adminpoint.business_allowed(${orgB},${projectB},'clients') as ok`)[0].ok,false);await tx`reset role`;await tx`insert into adminpoint.role_permissions values(${orgB},${projectB},${roleB},'module.clients.read')`;await actor(other);assert.equal((await tx`select adminpoint.business_allowed(${orgB},${projectB},'clients') as ok`)[0].ok,true);assert.equal((await tx`select adminpoint.business_allowed(${orgB},${projectB},'clients',true) as ok`)[0].ok,false);await actor();});
 await t.test('record identity and optimistic revision cannot be forged',async()=>{await assert.rejects(tx.savepoint(sp=>sp`update adminpoint.business_records set project_id=${projectB},organization_id=${orgB} where id=${contact}`));await tx`update adminpoint.business_records set data=data||'{"name":"New name"}',revision=999 where id=${contact}`;assert.equal((await tx`select revision from adminpoint.business_records where id=${contact}`)[0].revision,2);});
 const journal=await insert('accounting','journals',{name:'Test journal',status:'nacrt'});
 await t.test('unbalanced journals cannot post and posted lines cannot be changed or archived',async()=>{
  const debit=await insert('accounting','journal_lines',{journal_id:journal,debit_cents:100,credit_cents:0});await assert.rejects(tx.savepoint(sp=>sp`update adminpoint.business_records set data=data||'{"status":"proknjiženo"}' where id=${journal}`),{code:'23514'});
  await insert('accounting','journal_lines',{journal_id:journal,debit_cents:0,credit_cents:100});await tx`update adminpoint.business_records set data=data||'{"status":"proknjiženo"}' where id=${journal}`;
  await assert.rejects(tx.savepoint(sp=>sp`update adminpoint.business_records set data=data||'{"name":"forged"}' where id=${journal}`),{code:'23514'});
  await assert.rejects(tx.savepoint(sp=>sp`update adminpoint.business_records set archived=true where id=${debit}`),{code:'23514'});
  await assert.rejects(tx.savepoint(async()=>{await insert('accounting','journal_lines',{journal_id:journal,debit_cents:10,credit_cents:0});}),{code:'23514'});
 });
 await t.test('stock outflow cannot exceed actual stock; movements are immutable',async()=>{
  const item=await insert('catalog','services',{name:'Synthetic item'}),location=await insert('inventory','locations',{name:'Synthetic location'});
  await assert.rejects(tx.savepoint(async()=>{await insert('inventory','stock_movements',{service_id:item,location_id:location,direction:'izlaz',quantity:1});}),{code:'23514'});
  const movement=await insert('inventory','stock_movements',{service_id:item,location_id:location,direction:'ulaz',quantity:3});await insert('inventory','stock_movements',{service_id:item,location_id:location,direction:'izlaz',quantity:3});
  await assert.rejects(tx.savepoint(async()=>{await insert('inventory','stock_movements',{service_id:item,location_id:location,direction:'izlaz',quantity:1});}),{code:'23514'});
  await assert.rejects(tx.savepoint(sp=>sp`update adminpoint.business_records set archived=true where id=${movement}`),{code:'23514'});
 });
 await t.test('role management cannot promote a different project and cannot remove its last manager',async()=>{
  await assert.rejects(tx.savepoint(sp=>sp`select adminpoint.manage_business_role(${projectB},'forged',array['project.manage'])`),{code:'42501'});
  await assert.rejects(tx.savepoint(sp=>sp`select adminpoint.assign_business_member(${project},${user},${role},false)`),{code:'22023'});
  const [created]=await tx`select adminpoint.manage_business_role(${project},'Native viewer',array['project.read','module.clients.read']) as id`;assert.ok(created.id);
 });
 await t.test('portal members see only their own requests and cannot approve themselves',async()=>{
  const portalRole=randomUUID();await tx`reset role`;await tx`insert into adminpoint.roles(id,organization_id,project_id,name) values(${portalRole},${org},${project},'Portal member')`;await tx`insert into adminpoint.role_permissions values(${org},${project},${portalRole},'project.read'),(${org},${project},${portalRole},'module.customer_portal.read'),(${org},${project},${portalRole},'module.customer_portal.write')`;await tx`insert into adminpoint.memberships values(${org},${project},${other},${portalRole},true)`;await tx`insert into adminpoint.enabled_modules values(${org},${project},'customer_portal',true)`;await actor();
  const managers=await insert('customer_portal','client_requests',{name:'Manager request',status:'zaprimljen'});await actor(other);const own=await insert('customer_portal','client_requests',{name:'Own request',status:'zaprimljen'});
  assert.equal((await tx`select * from adminpoint.business_records where project_id=${project} and resource='client_requests'`).length,1);assert.equal((await tx`update adminpoint.business_records set data=data||'{"name":"forged"}' where id=${managers} returning id`).length,0);
  await assert.rejects(tx.savepoint(sp=>sp`update adminpoint.business_records set data=data||'{"status":"dovršen"}' where id=${own}`),{code:'23514'});
  await assert.rejects(tx.savepoint(async()=>{await insert('customer_portal','client_requests',{name:'No status'});}),{code:'23514'});await actor();
 });
 await t.test('native archive restore preserves contents and hidden dependent records prevent archiving',async()=>{
  const simple=await insert('clients','contacts',{name:'Restorable contact'});await tx`update adminpoint.business_records set archived=true where id=${simple}`;await tx`update adminpoint.business_records set archived=false where id=${simple}`;assert.equal((await tx`select data->>'name' as name from adminpoint.business_records where id=${simple}`)[0].name,'Restorable contact');
  await tx`update adminpoint.business_records set archived=true where id=${simple}`;await assert.rejects(tx.savepoint(sp=>sp`update adminpoint.business_records set archived=false,data='{}' where id=${simple}`),{code:'23514'});
  await insert('invoices','invoices',{number:'Synthetic linked invoice',client_id:contact,status:'nacrt'});await tx`reset role`;const [member]=await tx`select role_id from adminpoint.memberships where project_id=${project} and user_id=${other}`;await tx`insert into adminpoint.role_permissions values(${org},${project},${member.role_id},'module.clients.read'),(${org},${project},${member.role_id},'module.clients.write')`;await actor(other);
  assert.equal((await tx`select * from adminpoint.business_records where resource='invoices' and project_id=${project}`).length,0);
  await assert.rejects(tx.savepoint(sp=>sp`update adminpoint.business_records set archived=true where id=${contact}`),{code:'23514'});await actor();
 });
 await t.test('disabled module removes read and write access without deleting data',async()=>{await tx`select adminpoint.set_project_module(${project},'tasks',false)`;await assert.rejects(tx.savepoint(async()=>{await insert('tasks','tasks',{name:'disabled'});}),{code:'42501'});assert.equal((await tx`select adminpoint.business_allowed(${org},${project},'tasks') as ok`)[0].ok,false);});
 throw new Error('ROLLBACK_NATIVE_TEST');
 });}catch(error){if(!(error instanceof Error)||error.message!=='ROLLBACK_NATIVE_TEST')throw error;}finally{await sql.end();}});
