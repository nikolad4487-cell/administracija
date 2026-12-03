import {test} from 'node:test';
import assert from 'node:assert/strict';
import postgres from 'postgres';
import {randomUUID} from 'node:crypto';
const raw=process.env.TEST_DATABASE_URL;
if(!raw||!['localhost','127.0.0.1'].includes(new URL(raw).hostname)||!new URL(raw).pathname.endsWith('_test'))throw Error('Local *_test database required');
const db=postgres(raw,{max:1,onnotice:()=>{}});
test('system project management is scoped, transactional, auditable and reversible',async t=>{
 try{await db.begin(async tx=>{
  await tx`create schema if not exists auth`;await tx`create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz)`;
  const system=randomUUID(),manager=randomUUID(),member=randomUUID(),org=randomUUID(),other=randomUUID(),pending=randomUUID();
  await tx`insert into adminpoint.profiles(id,display_name) values(${system},'System'),(${manager},'Org manager'),(${member},'Project member')`;
  await tx`insert into auth.users values(${manager},'project-admin@example.test',now()),(${pending},'pending@example.test',null)`;
  await tx`insert into adminpoint.organizations(id,name) values(${org},'Organization A'),(${other},'Organization B')`;
  await tx`insert into adminpoint.administrators(user_id,organization_id) values(${system},null),(${manager},${org})`;
  const actor=async(id:string)=>{await tx`reset role`;await tx`select set_config('adminpoint.user_id',${id},true)`;await tx`set local role adminpoint_user`;};
  const save=(id:string|null,revision:number,organization:string|null,name='Project TEST',email:string|null=null,organizationName:string|null=null)=>tx`select adminpoint.system_save_project(${id},${revision},${organization},${organizationName},${name},'Test description','EUR','hr','Europe/Zagreb',${email}) as id`;
  await actor(system);let project:string;
  await t.test('new project binds organization and a confirmed administrator atomically',async()=>{
   const [created]=await save(null,0,org,'Project TEST','project-admin@example.test');project=created.id;
   const [data]=await tx`select adminpoint.system_project_snapshot() as snapshot`;const p=data.snapshot.projects.find((p:{id:string})=>p.id===project);
   assert.equal(p.organization_id,org);assert.equal(p.administrators[0].email,'project-admin@example.test');assert.equal(p.revision,1);
   await actor(manager);assert.equal((await tx`select adminpoint.business_allowed(${org},${project},'access',true) as ok`)[0].ok,true);await actor(system);
  });
  await t.test('organization administrators and members cannot use central mutations or inventory',async()=>{
   for(const user of [manager,member]){await actor(user);await assert.rejects(tx.savepoint(sp=>sp`select adminpoint.system_project_snapshot()`),{code:'42501'});await assert.rejects(tx.savepoint(sp=>sp`select adminpoint.system_project_lifecycle(${project},1,'delete','Project TEST')`),{code:'42501'});await assert.rejects(tx.savepoint(async()=>save(null,0,org)),{code:'42501'});}
   await actor(system);
  });
  await t.test('failed administrator assignment leaves no organization or project behind',async()=>{
   const before=(await tx`select adminpoint.system_project_snapshot() as snapshot`)[0].snapshot;
   for(const email of ['pending@example.test','missing@example.test','info@formapoint.online'])await assert.rejects(tx.savepoint(async()=>save(null,0,null,'Must roll back',email,'Must roll back org')),{code:'22023'});
   assert.deepEqual((await tx`select adminpoint.system_project_snapshot() as snapshot`)[0].snapshot,before);
  });
  await t.test('editing checks revisions and refuses organization moves',async()=>{
   await save(project,1,org,'Edited project TEST');await assert.rejects(tx.savepoint(async()=>save(project,1,org)),{code:'40001'});
   await assert.rejects(tx.savepoint(async()=>save(project,2,other)),{code:'22023'});
   const [created]=await save(null,0,null,'New organization project',null,'Created organization TEST');assert.ok(created.id);
  });
  await t.test('deletion requires exact confirmation, revokes module access and retains data',async()=>{
   await assert.rejects(tx.savepoint(sp=>sp`select adminpoint.system_project_lifecycle(${project},2,'delete','wrong name')`),{code:'22023'});
   await tx`reset role`;
   await tx`insert into adminpoint.project_connections(organization_id,project_id,provider,source_origin,remote_user_id,ciphertext,configured_by) values(${org},${project},'formapoint','https://heseilggogbtmqeuwlku.supabase.co',${randomUUID()},${'v1.'+'x'.repeat(60)},${system})`;
   await actor(system);
   await tx`select adminpoint.system_project_lifecycle(${project},2,'delete','Edited project TEST')`;
   await tx`reset role`;assert.equal((await tx`select enabled from adminpoint.project_connections where project_id=${project}`)[0].enabled,false);await actor(system);
   await actor(manager);assert.equal((await tx`select id from adminpoint.projects where id=${project}`).length,0);assert.equal((await tx`select adminpoint.business_allowed(${org},${project},'access',true) as ok`)[0].ok,false);
   await actor(system);const snapshot=(await tx`select adminpoint.system_project_snapshot() as data`)[0].data;assert.ok(snapshot.projects.find((p:{id:string})=>p.id===project).deleted_at);
   await tx`select adminpoint.system_project_lifecycle(${project},3,'restore',null)`;
   await tx`reset role`;assert.equal((await tx`select enabled from adminpoint.project_connections where project_id=${project}`)[0].enabled,false);await actor(system);
   assert.ok((await tx`select id from adminpoint.projects where id=${project}`).length);assert.ok((await tx`select action from adminpoint.audit_logs where project_id=${project} and action='system.project.delete'`).length);
  });
  await t.test('blocked system administrator immediately loses all central privileges',async()=>{
   await tx`reset role`;await tx`update adminpoint.profiles set blocked=true where id=${system}`;await actor(system);await assert.rejects(tx.savepoint(sp=>sp`select adminpoint.system_project_snapshot()`),{code:'42501'});
  });
  throw Error('ROLLBACK_SYSTEM_PROJECTS');
 });}catch(e){if(!(e instanceof Error)||e.message!=='ROLLBACK_SYSTEM_PROJECTS')throw e;}finally{await db.end();}
});
