import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import postgres from 'postgres';
const url=process.env.TEST_DATABASE_URL;
if(!url||!new URL(url).pathname.endsWith('_test'))throw new Error('Potreban je zaseban *_test DATABASE_URL.');
const sql=postgres(url,{max:1,onnotice:()=>{}});
test('phase three own profile and session revocation under real RLS',async t=>{
 try{await sql.begin(async tx=>{
  const a=randomUUID(),b=randomUUID(),sa=randomUUID(),sb=randomUUID();
  await tx`insert into adminpoint.profiles(id,display_name) values(${b},'B')`;
  await tx`select set_config('adminpoint.user_id',${a},true)`;await tx`set local role adminpoint_user`;
  await t.test('self provisioning creates profile without memberships',async()=>{await tx`insert into adminpoint.profiles(id,display_name) values(${a},'A')`;assert.equal((await tx`select * from adminpoint.memberships`).length,0);});
  await t.test('own name writable; another profile hidden',async()=>{assert.equal((await tx`update adminpoint.profiles set display_name='Changed' where id=${a} returning id`).length,1);assert.equal((await tx`update adminpoint.profiles set display_name='attack' where id=${b} returning id`).length,0);});
  await t.test('cannot change block or global revocation fields directly',async()=>{for(const query of [()=>tx`update adminpoint.profiles set blocked=false where id=${a}`,()=>tx`update adminpoint.profiles set sessions_revoked_before='epoch' where id=${a}`])await assert.rejects(tx.savepoint(async()=>{await query();}),{code:'42501'});});
  await tx`insert into adminpoint.auth_sessions(id,user_id) values(${sa},${a})`;
  await tx`reset role`;await tx`insert into adminpoint.auth_sessions(id,user_id) values(${sb},${b})`;await tx`set local role adminpoint_user`;
  await t.test('session ledger and event log isolate users',async()=>{assert.equal((await tx`select * from adminpoint.auth_sessions`).length,1);await assert.rejects(tx.savepoint(async sp=>{await sp`insert into adminpoint.auth_events(user_id,kind) values(${b},'signed_in')`;}),{code:'42501'});});
  await t.test('self cannot un-revoke or delete session records',async()=>{await assert.rejects(tx.savepoint(async sp=>{await sp`update adminpoint.auth_sessions set revoked_at=null`;}),{code:'42501'});await assert.rejects(tx.savepoint(async sp=>{await sp`delete from adminpoint.auth_sessions`;}),{code:'42501'});});
  await t.test('global revocation affects only current actor and records event',async()=>{await tx`select adminpoint.revoke_my_sessions()`;assert.ok((await tx`select revoked_at from adminpoint.auth_sessions where id=${sa}`)[0].revoked_at);assert.equal((await tx`select kind from adminpoint.auth_events where user_id=${a}`)[0].kind,'all_sessions_revoked');await tx`reset role`;assert.equal((await tx`select revoked_at from adminpoint.auth_sessions where id=${sb}`)[0].revoked_at,null);await tx`set local role adminpoint_user`;});
  await t.test('blocked account cannot read profile or revoke sessions',async()=>{await tx`reset role`;await tx`update adminpoint.profiles set blocked=true where id=${a}`;await tx`set local role adminpoint_user`;assert.equal((await tx`select * from adminpoint.profiles`).length,0);await assert.rejects(tx.savepoint(async sp=>{await sp`select adminpoint.revoke_my_sessions()`;}),{code:'42501'});});
  throw new Error('rollback_auth_test');
 }).catch(e=>{if(e.message!=='rollback_auth_test')throw e;});}
 finally{await sql.end();}
});
