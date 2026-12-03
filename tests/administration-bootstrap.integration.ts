import {test} from 'node:test';
import assert from 'node:assert/strict';
import postgres from 'postgres';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
const raw=process.env.TEST_DATABASE_URL;
if(!raw||!['localhost','127.0.0.1'].includes(new URL(raw).hostname)||!new URL(raw).pathname.endsWith('_test'))throw Error('Local *_test database required');
const db=postgres(raw,{max:1,onnotice:()=>{}});
test('operator SQL assigns confirmed accounts, blocks mailbox, and is repeatable',async()=>{
 try{await db.begin(async tx=>{
  await tx`create schema if not exists auth`;
  await tx`create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz)`;
  const a=randomUUID(),b=randomUUID(),info=randomUUID(),org=randomUUID();
  await tx`insert into auth.users values(${a},'admin@adminova.online',now()),(${b},'admin@formapoint.online',now()),(${info},'info@formapoint.online',now())`;
  await tx`insert into adminpoint.profiles(id,display_name) values(${info},'Mail')`;
  await tx`insert into adminpoint.organizations(id,name) values(${org},'Roles SQL TEST')`;
  await tx`insert into adminpoint.projects(id,organization_id,name) values('cba6b7cd-5090-4576-9f4e-0400c388c6da',${org},'FormaPoint') on conflict do nothing`;
  const script=await readFile('docs/sql/assign-administration-accounts.sql','utf8');
  await tx.unsafe(script);await tx.unsafe(script);
  const bundle=(await readFile('docs/sql/supabase-administration-roles.sql','utf8')).replace(/^begin;$/m,'').replace(/^commit;$/m,'');
  await tx.unsafe(bundle);await tx.unsafe(bundle);
  assert.equal((await tx`select count(*)=2 as ok from adminpoint.administrators where user_id in(${a},${b}) and active`)[0].ok,true);
  assert.equal((await tx`select blocked from adminpoint.profiles where id=${info}`)[0].blocked,true);
  await tx`update auth.users set email_confirmed_at=null where id=${a}`;
  await assert.rejects(tx.savepoint(sp=>sp.unsafe(script)),{code:'P0001'});
  throw Error('ROLLBACK');
 });}catch(e){if(!(e instanceof Error)||e.message!=='ROLLBACK')throw e;}finally{await db.end();}
});
