import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import postgres from 'postgres';
const raw=process.env.TEST_DATABASE_URL;
if(!raw||!['localhost','127.0.0.1'].includes(new URL(raw).hostname)||!new URL(raw).pathname.endsWith('_test'))throw Error('Local *_test database required.');
const sql=postgres(raw,{max:1,onnotice:()=>{}});
test('module activation is scoped, audited and fail closed',async t=>{
 try{await sql.begin(async tx=>{
  const user=randomUUID(),other=randomUUID(),org=randomUUID(),foreignOrg=randomUUID(),project=randomUUID(),foreignProject=randomUUID(),role=randomUUID();
  await tx`insert into adminpoint.profiles(id,display_name) values(${user},'Module admin'),(${other},'Other')`;
  await tx`insert into adminpoint.organizations(id,name) values(${org},'A'),(${foreignOrg},'B')`;
  await tx`insert into adminpoint.projects(id,organization_id,name) values(${project},${org},'A'),(${foreignProject},${foreignOrg},'B')`;
  await tx`insert into adminpoint.roles(id,organization_id,project_id,name) values(${role},${org},${project},'Manager')`;
  await tx`insert into adminpoint.role_permissions values(${org},${project},${role},'project.read'),(${org},${project},${role},'documents.read')`;
  await tx`insert into adminpoint.memberships values(${org},${project},${user},${role},true)`;
  const asUser=async()=>{await tx`select set_config('adminpoint.user_id',${user},true)`;await tx`set local role adminpoint_user`;};
  await asUser();
  await t.test('reader cannot enable modules or edit global catalogue',async()=>{
   await assert.rejects(tx.savepoint(sp=>sp`select adminpoint.set_project_module(${project},'documents',true)`),{code:'42501'});
   await assert.rejects(tx.savepoint(sp=>sp`update adminpoint.modules set status='available' where code='orders'`),{code:'42501'});
   await assert.rejects(tx.savepoint(sp=>sp`insert into adminpoint.enabled_modules values(${org},${project},'documents',true)`),{code:'42501'});
  });
  await tx`reset role`;await tx`insert into adminpoint.role_permissions values(${org},${project},${role},'project.manage')`;await asUser();
  await t.test('manager activates own available module and records actor audit',async()=>{await tx`select adminpoint.set_project_module(${project},'documents',true)`;assert.equal((await tx`select enabled from adminpoint.enabled_modules where project_id=${project}`)[0].enabled,true);await tx`reset role`;assert.equal((await tx`select actor_id from adminpoint.audit_logs where project_id=${project} and action='enabled_modules.insert'`)[0].actor_id,user);await asUser();});
  await t.test('foreign project and planned modules cannot be enabled',async()=>{await assert.rejects(tx.savepoint(sp=>sp`select adminpoint.set_project_module(${foreignProject},'documents',true)`),{code:'42501'});await assert.rejects(tx.savepoint(sp=>sp`select adminpoint.set_project_module(${project},'orders',true)`),{code:'22023'});});
  const dependency='test_dependency_'+randomUUID().replaceAll('-',''),child='test_child_'+randomUUID().replaceAll('-','');
  await tx`reset role`;await tx`insert into adminpoint.modules(code,name,status,dependencies) values(${dependency},'Dependency','available','{}'),(${child},'Child','available',${[dependency]})`;await asUser();
  await t.test('dependencies required; disabling dependencies of enabled module rejected',async()=>{
   await assert.rejects(tx.savepoint(sp=>sp`select adminpoint.set_project_module(${project},${child},true)`),{code:'22023'});
   await tx`select adminpoint.set_project_module(${project},${dependency},true)`;await tx`select adminpoint.set_project_module(${project},${child},true)`;
   await assert.rejects(tx.savepoint(sp=>sp`select adminpoint.set_project_module(${project},${dependency},false)`),{code:'22023'});
   await tx`select adminpoint.set_project_module(${project},${child},false)`;await tx`select adminpoint.set_project_module(${project},${dependency},false)`;
  });
  await tx`reset role`;const [doc]=await tx`insert into adminpoint.documents(organization_id,project_id,filename,mime_type,size_bytes) values(${org},${project},'retained.txt','text/plain',10) returning id`;await asUser();
  await t.test('disable hides documents without deleting; re-enable restores',async()=>{assert.equal((await tx`select id from adminpoint.documents where id=${doc.id}`).length,1);await tx`select adminpoint.set_project_module(${project},'documents',false)`;assert.equal((await tx`select id from adminpoint.documents where id=${doc.id}`).length,0);await tx`select adminpoint.set_project_module(${project},'documents',true)`;assert.equal((await tx`select id from adminpoint.documents where id=${doc.id}`).length,1);});
  await tx`reset role`;await tx`update adminpoint.profiles set blocked=true where id=${user}`;await asUser();
  await t.test('blocked manager cannot change activation',async()=>{await assert.rejects(tx.savepoint(sp=>sp`select adminpoint.set_project_module(${project},'documents',false)`),{code:'42501'});});
  throw Error('rollback_modules');
 }).catch(e=>{if(e.message!=='rollback_modules')throw e;});}finally{await sql.end();}
});
