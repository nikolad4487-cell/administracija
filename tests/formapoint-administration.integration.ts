import {test} from 'node:test';import assert from 'node:assert/strict';import {randomUUID,createHash} from 'node:crypto';import {readFile} from 'node:fs/promises';import postgres from 'postgres';
const raw=process.env.TEST_DATABASE_URL;
if(!raw||!['localhost','127.0.0.1'].includes(new URL(raw).hostname)||!new URL(raw).pathname.endsWith('_test'))throw Error('Local *_test database required');
const sql=postgres(raw,{max:1,onnotice:()=>{}});
test('full administration and temporary transport preserve tenant, session, quota and replay boundaries',async t=>{
 try{await sql.begin(async tx=>{
  const user=randomUUID(),other=randomUUID(),org=randomUUID(),project=randomUUID(),role=randomUUID(),sid=randomUUID(),hash=createHash('sha256').update('synthetic source token').digest('hex');
  await tx`insert into adminpoint.profiles(id,display_name) values(${user},'Synthetic source manager'),(${other},'Other')`;
  await tx`insert into adminpoint.organizations(id,name) values(${org},'A')`;await tx`insert into adminpoint.projects(id,organization_id,name,mode) values(${project},${org},'A','adapter')`;
  await tx`insert into adminpoint.roles(id,organization_id,project_id,name) values(${role},${org},${project},'Manager')`;
  await tx`insert into adminpoint.role_permissions values(${org},${project},${role},'project.read'),(${org},${project},${role},'project.manage')`;
  await tx`insert into adminpoint.memberships values(${org},${project},${user},${role},true)`;
  await tx`insert into adminpoint.integrations(organization_id,project_id,adapter,enabled,configuration) values(${org},${project},'formapoint',true,'{"source_origin":"https://heseilggogbtmqeuwlku.supabase.co","read_only":true}')`;
  await tx`insert into adminpoint.enabled_modules values(${org},${project},'formapoint',true)`;
  const actor=async(id=user)=>{await tx`reset role`;await tx`select set_config('adminpoint.user_id',${id},true)`;await tx`set local role adminpoint_user`;};await actor();
  await tx`select adminpoint.register_formapoint_session(${project},${sid},${hash},${randomUUID()},clock_timestamp()+interval '30 minutes')`;
  const begin=async(size=3145728)=>{const [r]=await tx`select adminpoint.begin_formapoint_upload(${project},${sid},${hash},'supabase','/functions/v1/upload','POST','multipart/form-data; boundary=TEST',${size}) as id`;return r.id;};
  await t.test('read-only binding cannot execute or allocate full-administration actions',async()=>{assert.equal((await tx`select adminpoint.formapoint_admin_allowed(${project}) as ok`)[0].ok,false);await assert.rejects(tx.savepoint(async()=>{await begin();}),{code:'42501'});});
  await tx`reset role`;await tx`update adminpoint.integrations set configuration=configuration||'{"read_only":false,"access_mode":"administration"}' where project_id=${project}`;await actor();
  await t.test('explicit administration binding is required and direct allocation/update is denied',async()=>{assert.equal((await tx`select adminpoint.formapoint_admin_allowed(${project}) as ok`)[0].ok,true);await assert.rejects(tx.savepoint(sp=>sp`update adminpoint.integrations set enabled=false where project_id=${project}`),{code:'42501'});await assert.rejects(tx.savepoint(sp=>sp`insert into adminpoint.formapoint_uploads select * from adminpoint.formapoint_uploads`),{code:'42501'});});
  const item=await begin();
  await t.test('large part bytes survive without transformation; oversized or foreign parts rejected',async()=>{const bytes=Buffer.alloc(3145728,65);await tx`insert into adminpoint.formapoint_upload_parts values(${item},0,${bytes})`;assert.ok(Buffer.from((await tx`select data from adminpoint.formapoint_upload_parts where upload_id=${item}`)[0].data).equals(bytes));await assert.rejects(tx.savepoint(sp=>sp`insert into adminpoint.formapoint_upload_parts values(${item},1,${Buffer.from('x')})`));await actor(other);assert.equal((await tx`select * from adminpoint.formapoint_uploads`).length,0);assert.equal((await tx`select * from adminpoint.formapoint_upload_parts`).length,0);await actor();});
  await t.test('completion is bound to the local session and can be claimed only once',async()=>{await assert.rejects(tx.savepoint(sp=>sp`select adminpoint.claim_formapoint_upload(${item},${randomUUID()},${hash})`),{code:'55000'});await tx`select adminpoint.claim_formapoint_upload(${item},${sid},${hash})`;await assert.rejects(tx.savepoint(sp=>sp`select adminpoint.claim_formapoint_upload(${item},${sid},${hash})`),{code:'55000'});await assert.rejects(tx.savepoint(sp=>sp`update adminpoint.formapoint_uploads set claimed=false where id=${item}`),{code:'42501'});await tx`delete from adminpoint.formapoint_uploads where id=${item}`;assert.equal((await tx`select * from adminpoint.formapoint_upload_parts where upload_id=${item}`).length,0);});
  await t.test('global temporary quota is enforced without needing to upload all payload bytes',async()=>{await begin(22*1024*1024);await begin(22*1024*1024);await assert.rejects(tx.savepoint(async()=>{await begin(22*1024*1024);}),{code:'54000'});await tx`delete from adminpoint.formapoint_uploads where project_id=${project}`;});
  await t.test('expired temporary blobs are removed; audit contains operation names, not payloads',async()=>{const expiring=await begin(1);await tx`reset role`;await tx`update adminpoint.formapoint_uploads set expires_at=now()-interval '1 minute' where id=${expiring}`;await actor();await tx`select adminpoint.cleanup_formapoint_uploads()`;await tx`select adminpoint.record_formapoint_admin_event(${project},'POST.upload.started')`;await tx`reset role`;assert.equal((await tx`select * from adminpoint.formapoint_uploads where id=${expiring}`).length,0);assert.equal((await tx`select action from adminpoint.audit_logs where project_id=${project} and action='formapoint.admin.POST.upload.started'`).length,1);await actor();});
  await t.test('disabled module revokes full access',async()=>{await tx`select adminpoint.set_project_module(${project},'formapoint',false)`;assert.equal((await tx`select adminpoint.formapoint_admin_allowed(${project}) as ok`)[0].ok,false);});
  await t.test('full administration setup and verification are repeatable in an isolated Auth fixture',async()=>{
   await tx`reset role`;
   const [existing]=await tx`select exists(select 1 from pg_namespace where nspname='auth') as present`;assert.equal(existing.present,false);
   await tx`create schema auth`;await tx`create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz)`;
   await tx`insert into auth.users values(${user},'admin@formapoint.online',now())`;
   const bundle=(await readFile('docs/sql/supabase-formapoint-administration.sql','utf8')).replace(/^begin;$/m,'').replace(/^commit;$/m,'');
   await tx.unsafe(bundle);await tx.unsafe(bundle);
   const [report]=await tx.unsafe(await readFile('docs/sql/verify-formapoint-administration.sql','utf8'));for(const [key,value] of Object.entries(report))assert.equal(value,true,key);
   const native=(await readFile('docs/sql/supabase-native-modules.sql','utf8')).replace(/^begin;$/m,'').replace(/^commit;$/m,'');await tx.unsafe(native);await tx.unsafe(native);const [nativeReport]=await tx.unsafe(await readFile('docs/sql/verify-native-modules.sql','utf8'));for(const [key,value] of Object.entries(nativeReport))assert.equal(value,true,key);
  });
  throw Error('rollback_full_fp');
 }).catch(e=>{if(e.message!=='rollback_full_fp')throw e;});}finally{await sql.end();}
});
