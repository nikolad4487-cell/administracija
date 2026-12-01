import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import postgres from 'postgres';
const raw=process.env.TEST_DATABASE_URL;
if(!raw||!['127.0.0.1','localhost'].includes(new URL(raw).hostname)||!new URL(raw).pathname.endsWith('_test'))throw Error('Local *_test database required.');
const sql=postgres(raw,{max:1,onnotice:()=>{}});
test('FormaPoint bootstrap and connection ledger isolate users, projects and sessions',async t=>{
 try{await sql.begin(async tx=>{
  assert.equal((await tx`select exists(select 1 from pg_namespace where nspname='auth') as present`)[0].present,false);
  await tx`create schema auth`;await tx`create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz)`;
  const owner=randomUUID(),other=randomUUID(),sid=randomUUID(),otherSid=randomUUID(),remote=randomUUID(),hash=createHash('sha256').update('synthetic token').digest('hex'),project='cba6b7cd-5090-4576-9f4e-0400c388c6da';
  await tx`insert into auth.users values(${owner},'admin@formapoint.online',now())`;
  const bootstrap=await readFile('docs/sql/bootstrap-formapoint-project.sql','utf8');
  const bundle=(await readFile('docs/sql/supabase-formapoint-setup.sql','utf8')).replace(/^begin;$/m,'').replace(/^commit;$/m,'');
  await tx.unsafe(bundle);await tx.unsafe(bundle);
  await t.test('SQL verification returns all true after repeatable atomic bundle',async()=>{const [report]=await tx.unsafe(await readFile('docs/sql/verify-supabase-formapoint.sql','utf8'));for(const [key,value] of Object.entries(report))assert.equal(value,true,key);});
  await tx`insert into adminpoint.profiles(id,display_name) values(${other},'Other')`;
  const asUser=async(user=owner)=>{await tx`reset role`;await tx`select set_config('adminpoint.user_id',${user},true)`;await tx`set local role adminpoint_user`;};await asUser();
  await t.test('bootstrap is repeatable and grants only the requested project manager',async()=>{assert.equal((await tx`select * from adminpoint.memberships where project_id=${project}`).length,1);assert.equal((await tx`select adminpoint.formapoint_allowed(${project}) as ok`)[0].ok,true);});
  await t.test('session stores hash and identity binding, never plaintext credentials',async()=>{await tx`select adminpoint.register_formapoint_session(${project},${sid},${hash},${remote},clock_timestamp()+interval '30 minutes')`;const [row]=await tx`select * from adminpoint.formapoint_sessions where project_id=${project}`;assert.equal(row.user_id,owner);assert.equal(row.local_session_id,sid);assert.equal(row.token_hash,hash);for(const field of ['password','token','refresh_token','access_token'])assert.equal(field in row,false);assert.equal((await tx`select token_hash from adminpoint.formapoint_sessions where local_session_id=${otherSid}`).length,0);});
  await t.test('another user cannot see or register the remote session',async()=>{await asUser(other);assert.equal((await tx`select * from adminpoint.formapoint_sessions`).length,0);await assert.rejects(tx.savepoint(sp=>sp`select adminpoint.register_formapoint_session(${project},${otherSid},${'f'.repeat(64)},${remote},clock_timestamp()+interval '30 minutes')`),{code:'42501'});await asUser();});
  await t.test('ledger cannot be inserted, unrevoked or deleted directly',async()=>{for(const query of [()=>tx`update adminpoint.formapoint_sessions set revoked_at=null`,()=>tx`delete from adminpoint.formapoint_sessions`,()=>tx`insert into adminpoint.formapoint_sessions select * from adminpoint.formapoint_sessions`])await assert.rejects(tx.savepoint(async()=>{await query();}),{code:'42501'});});
  await t.test('read audit records actor; arbitrary event content rejected',async()=>{await tx`select adminpoint.record_formapoint_event(${project},'read_orders_started')`;await tx`select adminpoint.record_formapoint_event(${project},'read_orders_succeeded')`;assert.equal((await tx`select actor_id from adminpoint.audit_logs where project_id=${project} and action='formapoint.read_orders_succeeded'`)[0].actor_id,owner);await assert.rejects(tx.savepoint(sp=>sp`select adminpoint.record_formapoint_event(${project},'password=do-not-log')`),{code:'22023'});});
  await t.test('revocation affects only the matching local session',async()=>{await tx`select adminpoint.revoke_formapoint_session(${project},${otherSid})`;assert.equal((await tx`select revoked_at from adminpoint.formapoint_sessions where token_hash=${hash}`)[0].revoked_at,null);await tx`select adminpoint.revoke_formapoint_session(${project},${sid})`;assert.ok((await tx`select revoked_at from adminpoint.formapoint_sessions where token_hash=${hash}`)[0].revoked_at);});
  await t.test('disabled module denies registry and new source sessions',async()=>{await tx`select adminpoint.set_project_module(${project},'formapoint',false)`;assert.equal((await tx`select * from adminpoint.formapoint_sessions`).length,0);assert.equal((await tx`select adminpoint.formapoint_allowed(${project}) as ok`)[0].ok,false);await assert.rejects(tx.savepoint(sp=>sp`select adminpoint.register_formapoint_session(${project},${sid},${'f'.repeat(64)},${remote},clock_timestamp()+interval '30 minutes')`),{code:'42501'});await tx`select adminpoint.set_project_module(${project},'formapoint',true)`;});
  await t.test('bootstrap refuses ambiguous owner email',async()=>{await tx`reset role`;await tx`insert into auth.users values(${other},'ADMIN@FORMAPOINT.ONLINE',now())`;await assert.rejects(tx.savepoint(sp=>sp.unsafe(bootstrap)),{code:'P0001'});await tx`delete from auth.users where id=${other}`;});
  await t.test('blocked owner loses connector access',async()=>{await tx`update adminpoint.profiles set blocked=true where id=${owner}`;await asUser();assert.equal((await tx`select adminpoint.formapoint_allowed(${project}) as ok`)[0].ok,false);});
  throw Error('rollback_formapoint');
 }).catch(e=>{if(e.message!=='rollback_formapoint')throw e;});}finally{await sql.end();}
});
