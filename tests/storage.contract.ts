import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import postgres from 'postgres';
const raw=process.env.TEST_DATABASE_URL;
if(!raw)throw new Error('Nedostaje TEST_DATABASE_URL.');
const url=new URL(raw);
if(!['localhost','127.0.0.1'].includes(url.hostname)||!url.pathname.endsWith('_test'))throw new Error('Storage SQL contract test dopušten je samo na lokalnoj *_test bazi.');
const sql=postgres(raw,{max:1,onnotice:()=>{}});
test('Supabase Storage SQL policy contract (local fixture, not live service)',async t=>{
try {
 await sql.begin(async tx=>{
  const [existing]=await tx`select exists(select 1 from pg_namespace where nspname in ('auth','storage')) as present`;
  assert.equal(existing.present,false,'Test odbija postojeće Auth/Storage sheme.');
  await tx.unsafe(await readFile('tests/support/storage-contract.sql','utf8'));
  const setup=(await readFile('docs/sql/supabase-storage-setup.sql','utf8')).replace(/^begin;$/m,'').replace(/^commit;$/m,'');
  await tx.unsafe(setup);await tx.unsafe(setup);
  await t.test('SQL Editor read-only verification returns all true',async()=>{
   const [report]=await tx.unsafe(await readFile('docs/sql/verify-supabase-storage.sql','utf8'));
   assert.ok(report);for(const [key,value] of Object.entries(report))assert.equal(value,true,key);
  });
  const u=randomUUID(),v=randomUUID(),a=randomUUID(),b=randomUUID(),p=randomUUID(),q=randomUUID(),r=randomUUID(),s=randomUUID(),key=randomUUID(),keyB=randomUUID();
  await tx`insert into adminpoint.profiles(id,display_name) values(${u},'Storage A'),(${v},'Storage B')`;
  await tx`insert into adminpoint.organizations(id,name) values(${a},'A'),(${b},'B')`;
  await tx`insert into adminpoint.projects(id,organization_id,name) values(${p},${a},'A'),(${q},${b},'B')`;
  await tx`insert into adminpoint.roles(id,organization_id,project_id,name) values(${r},${a},${p},'A'),(${s},${b},${q},'B')`;
  for(const permission of ['project.read','documents.read','documents.write'])await tx`insert into adminpoint.role_permissions values(${a},${p},${r},${permission}),(${b},${q},${s},${permission})`;
  await tx`insert into adminpoint.memberships values(${a},${p},${u},${r},true),(${b},${q},${v},${s},true)`;
  await tx`insert into adminpoint.modules(code,name) values('documents','Dokumenti') on conflict do nothing`;
  await tx`insert into adminpoint.enabled_modules values(${a},${p},'documents',true),(${b},${q},'documents',true)`;
  await tx`insert into adminpoint.documents(organization_id,project_id,storage_key,filename,mime_type,size_bytes) values(${a},${p},${key},'a.txt','text/plain',10),(${b},${q},${keyB},'b.txt','text/plain',10)`;
  const path=`${a}/${p}/${key}`,foreign=`${b}/${q}/${keyB}`;
  const sid=randomUUID(),issued=Math.floor(Date.now()/1000);
  const asUser=async(id:string,role='authenticated',claims:Record<string,unknown>={})=>{await tx`reset role`;await tx`select set_config('request.jwt.claim.sub',${id},true)`;await tx`select set_config('request.jwt.claims',${JSON.stringify({sub:id,iat:issued,session_id:sid,aal:'aal1',...claims})},true)`;if(role==='anon')await tx`set local role anon`;else await tx`set local role authenticated`;};
  await asUser(u);
  await t.test('authorized pending object insert succeeds',async()=>{await tx`insert into storage.objects(bucket_id,name) values('adminpoint-documents',${path}) returning id`;});
  await t.test('foreign object insert blocked despite broad policy',async()=>{await assert.rejects(tx.savepoint(async sp=>{await sp`insert into storage.objects(bucket_id,name) values('adminpoint-documents',${foreign})`;}),{code:'42501'});});
  await t.test('unregistered and traversal paths rejected',async()=>{for(const path of ['../secret',`${a}/${p}/${randomUUID()}`])await assert.rejects(tx.savepoint(async sp=>{await sp`insert into storage.objects(bucket_id,name) values('adminpoint-documents',${path})`;}),{code:'42501'});});
  await t.test('other organization cannot read object',async()=>{await asUser(v);assert.equal((await tx`select * from storage.objects where bucket_id='adminpoint-documents'`).length,0);await asUser(u);assert.equal((await tx`select * from storage.objects where bucket_id='adminpoint-documents'`).length,1);});
  await t.test('overwrite and delete blocked even with broad permissive policy',async()=>{assert.equal((await tx`update storage.objects set name=name where bucket_id='adminpoint-documents' returning id`).length,0);assert.equal((await tx`delete from storage.objects where bucket_id='adminpoint-documents' returning id`).length,0);});
  await t.test('disabled module immediately hides object',async()=>{await tx`reset role`;await tx`update adminpoint.enabled_modules set enabled=false where project_id=${p}`;await asUser(u);assert.equal((await tx`select * from storage.objects where bucket_id='adminpoint-documents'`).length,0);await tx`reset role`;await tx`update adminpoint.enabled_modules set enabled=true where project_id=${p}`;});
  await t.test('blocked user immediately loses storage access',async()=>{await tx`update adminpoint.profiles set blocked=true where id=${u}`;await asUser(u);assert.equal((await tx`select * from storage.objects where bucket_id='adminpoint-documents'`).length,0);await tx`reset role`;await tx`update adminpoint.profiles set blocked=false where id=${u}`;});
  await t.test('verified MFA requires AAL2 for direct Storage access',async()=>{
   await tx`reset role`;await tx`insert into auth.mfa_factors(user_id,status) values(${u},'verified')`;
   await asUser(u);assert.equal((await tx`select * from storage.objects where bucket_id='adminpoint-documents'`).length,0);
   await asUser(u,'authenticated',{aal:'aal2'});assert.equal((await tx`select * from storage.objects where bucket_id='adminpoint-documents'`).length,1);
   await tx`reset role`;await tx`delete from auth.mfa_factors where user_id=${u}`;
  });
  await t.test('revoked session denied even with fresh AAL2 JWT',async()=>{
   await tx`insert into adminpoint.auth_sessions(id,user_id,revoked_at) values(${sid},${u},now())`;
   await asUser(u,'authenticated',{aal:'aal2',iat:issued+60});assert.equal((await tx`select * from storage.objects where bucket_id='adminpoint-documents'`).length,0);
   await tx`reset role`;await tx`delete from adminpoint.auth_sessions where id=${sid}`;
  });
  await t.test('global cutoff rejects old JWT; new session allowed',async()=>{
   await tx`update adminpoint.profiles set sessions_revoked_before=to_timestamp(${issued}) where id=${u}`;
   await asUser(u,'authenticated',{iat:issued-1});assert.equal((await tx`select * from storage.objects where bucket_id='adminpoint-documents'`).length,0);
   await asUser(u,'authenticated',{iat:issued+1});assert.equal((await tx`select * from storage.objects where bucket_id='adminpoint-documents'`).length,1);
   await tx`reset role`;await tx`update adminpoint.profiles set sessions_revoked_before='epoch' where id=${u}`;
  });
  await t.test('missing or malformed JWT claims fail closed',async()=>{
   for(const claims of [{iat:null},{iat:'invalid'},{session_id:null}]){
    await asUser(u,'authenticated',claims);assert.equal((await tx`select * from storage.objects where bucket_id='adminpoint-documents'`).length,0);
   }
   await tx`reset role`;
  });
  await t.test('anonymous denied for private bucket, other bucket policy preserved',async()=>{
   await tx`insert into storage.buckets(id,name,public) values('unrelated','unrelated',false)`;
   await tx`insert into storage.objects(bucket_id,name) values('unrelated','example')`;
   await asUser('','anon');
   assert.equal((await tx`select * from storage.objects where bucket_id='adminpoint-documents'`).length,0);
   assert.equal((await tx`select * from storage.objects where bucket_id='unrelated'`).length,1);
   await tx`reset role`;
  });
  await t.test('uploaded document identity cannot be redirected',async()=>{await assert.rejects(tx.savepoint(async sp=>{await sp`update adminpoint.documents set storage_key=${randomUUID()} where storage_key=${key}`;}),{code:'23514'});});
  await t.test('user-specific fixture setup is repeatable without duplicate memberships',async()=>{
   await tx`reset role`;
   await tx`create table auth.users(id uuid primary key,email_confirmed_at timestamptz)`;
   const fixture=JSON.parse(await readFile('tests/support/live-storage-fixture.json','utf8'));
   for(const f of fixture.fixtures)await tx`insert into auth.users values(${f.user},now())`;
   const setup=(await readFile('docs/sql/prepare-storage-live-test.sql','utf8')).replace(/^begin;$/m,'').replace(/^commit;$/m,'');
   await tx.unsafe(setup);await tx.unsafe(setup);
   for(const f of fixture.fixtures){
    const [m]=await tx`select count(*)::int as n from adminpoint.memberships where user_id=${f.user} and project_id=${f.project}`;
    assert.equal(m.n,1);
    const [mod]=await tx`select enabled from adminpoint.enabled_modules where project_id=${f.project} and module_code='documents'`;
    assert.equal(mod.enabled,f.label==='A');
   }
  });
  throw new Error('rollback_storage_contract');
 }).catch(e=>{if(e.message!=='rollback_storage_contract')throw e;});
} finally {await sql.end();}
});
