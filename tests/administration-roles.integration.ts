import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import postgres from 'postgres';
const raw=process.env.TEST_DATABASE_URL;
if(!raw||!['localhost','127.0.0.1'].includes(new URL(raw).hostname)||!new URL(raw).pathname.endsWith('_test'))throw Error('Local *_test database required');
const sql=postgres(raw,{max:1,onnotice:()=>{}});
test('system and organization administration respect scope, revocation and RLS',async()=>{
 try{await sql.begin(async tx=>{
  const system=randomUUID(),manager=randomUUID(),member=randomUUID(),org=randomUUID(),foreign=randomUUID(),project=randomUUID(),other=randomUUID();
  await tx`insert into adminpoint.profiles(id,display_name) values(${system},'System'),(${manager},'Organization'),(${member},'Member')`;
  await tx`insert into adminpoint.organizations(id,name) values(${org},'A'),(${foreign},'B')`;
  await tx`insert into adminpoint.projects(id,organization_id,name) values(${project},${org},'A'),(${other},${foreign},'B')`;
  await tx`insert into adminpoint.administrators(user_id,organization_id) values(${system},null),(${manager},${org})`;
  await tx`insert into adminpoint.enabled_modules values(${org},${project},'clients',true),(${foreign},${other},'clients',false)`;
  const actor=async(id:string)=>{await tx`reset role`;await tx`select set_config('adminpoint.user_id',${id},true)`;await tx`set local role adminpoint_user`;};
  await actor(system);
  assert.equal((await tx`select id from adminpoint.projects where id in(${project},${other})`).length,2);
  assert.equal((await tx`select adminpoint.allowed(${foreign},${other},'project.manage') as ok`)[0].ok,true);
  assert.equal((await tx`select adminpoint.allowed(${org},${other},'project.manage') as ok`)[0].ok,false);
  assert.equal((await tx`select adminpoint.allowed(${org},${project},'invented.permission') as ok`)[0].ok,false);
  assert.equal((await tx`select adminpoint.business_allowed(${foreign},${other},'clients',true) as ok`)[0].ok,false);
  await actor(manager);
  assert.equal((await tx`select id from adminpoint.projects where id in(${project},${other})`).length,1);
  assert.equal((await tx`select adminpoint.business_allowed(${org},${project},'clients',true) as ok`)[0].ok,true);
  assert.equal((await tx`select adminpoint.allowed(${foreign},${other},'project.manage') as ok`)[0].ok,false);
  for(const id of [system,manager,member]){
   await actor(id);
   await assert.rejects(tx.savepoint(sp=>sp`insert into adminpoint.administrators(user_id) values(${member})`),{code:'42501'});
   await assert.rejects(tx.savepoint(sp=>sp`update adminpoint.administrators set active=false`),{code:'42501'});
  }
  await actor(member);assert.equal((await tx`select * from adminpoint.administrators`).length,0);
  await tx`reset role`;await tx`update adminpoint.profiles set blocked=true where id=${system}`;await actor(system);
  assert.equal((await tx`select adminpoint.allowed(${org},${project},'project.read') as ok`)[0].ok,false);
  await tx`reset role`;await tx`update adminpoint.administrators set active=false where user_id=${manager}`;await actor(manager);
  assert.equal((await tx`select adminpoint.allowed(${org},${project},'project.read') as ok`)[0].ok,false);
  throw Error('ROLLBACK_ADMINISTRATION_TEST');
 });}catch(e){if(!(e instanceof Error)||e.message!=='ROLLBACK_ADMINISTRATION_TEST')throw e;}finally{await sql.end();}
});
