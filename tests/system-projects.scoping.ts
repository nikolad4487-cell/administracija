// Real handlers and PostgreSQL; only the trusted Auth HTTP boundary is synthetic.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import postgres from 'postgres';
const raw=process.env.TEST_DATABASE_URL;
if(!raw||!['localhost','127.0.0.1'].includes(new URL(raw).hostname)||!new URL(raw).pathname.endsWith('_test'))throw Error('Local *_test database required');
process.env.DATABASE_URL=raw;process.env.CENTRAL_APP_HOSTS='system.test';process.env.NEXT_PUBLIC_SUPABASE_URL='https://auth.system-test.invalid';process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='synthetic-key';
const sql=postgres(raw,{max:1,onnotice:()=>{}}),system=randomUUID(),reader=randomUUID(),org=randomUUID(),sid=randomUUID();
const token='header.'+Buffer.from(JSON.stringify({iat:Math.floor(Date.now()/1000),session_id:sid})).toString('base64url')+'.signature';
let actor=system;const originalFetch=globalThis.fetch;
globalThis.fetch=async input=>{assert.equal(new URL(String(input)).origin,'https://auth.system-test.invalid');return Response.json({id:actor,email:'synthetic@example.test',factors:[]});};
const fields={organizationId:org,organizationName:null,name:'System API TEST',description:'Synthetic',currency:'EUR',language:'hr',timezone:'Europe/Zagreb',administratorEmail:null};
const req=(body?:object,headers:Record<string,string>={})=>new Request('https://system.test/api/system/projects',{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...headers},body:body?JSON.stringify(body):undefined});
test('central project API rejects forbidden roles, domains, invalid inputs and stale updates',async t=>{
 const {systemProjects}=await import('../src/lib/server/system-projects');let created:string|undefined,authTableCreated=false,authSchemaCreated=false;
 try{
  const [present]=await sql`select to_regclass('auth.users') is not null as yes`;
  if(!present.yes){authSchemaCreated=!(await sql`select exists(select 1 from pg_namespace where nspname='auth') as yes`)[0].yes;await sql`create schema if not exists auth`;await sql`create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz)`;authTableCreated=true;}
  await sql`insert into adminpoint.profiles(id,display_name) values(${system},'System TEST'),(${reader},'Reader TEST')`;
  await sql`insert into adminpoint.organizations(id,name) values(${org},'System API TEST')`;
  await sql`insert into adminpoint.administrators(user_id,organization_id) values(${system},null),(${reader},${org})`;
  await t.test('organization administrators cannot list, create or delete projects',async()=>{
   actor=reader;for(const body of [undefined,{action:'create',...fields},{action:'delete',id:randomUUID(),revision:1,confirmation:'fake'}]){const result=await systemProjects(req(body),!!body);assert.equal(result.status,403);}
   actor=system;
  });
  await t.test('central host and cookie mutation Origin are enforced',async()=>{
   assert.equal((await systemProjects(req(undefined,{host:'tenant.invalid','x-forwarded-host':'system.test'}))).status,403);
   assert.equal((await systemProjects(new Request('https://system.test/api/system/projects',{method:'POST',headers:{origin:'https://evil.invalid','Content-Type':'application/json'},body:'{}'}),true)).status,403);
   assert.equal((await systemProjects(req(undefined,{Authorization:'Bearer invalid'}))).status,401);
  });
  await t.test('strict validation prevents arbitrary privilege fields and invalid timezones',async()=>{
   for(const body of [{action:'create',...fields,userId:system},{action:'create',...fields,timezone:'Not/AZone'},{action:'create',...fields,organizationId:'fake'}])assert.equal((await systemProjects(req(body),true)).status,400);
  });
  await t.test('create, edit, delete and restore use actual revisions and audit',async()=>{
   const response=await systemProjects(req({action:'create',...fields}),true);assert.equal(response.status,201);created=(await response.json()).id;
   assert.equal((await systemProjects(req({action:'update',...fields,id:created,revision:1,name:'Edited API TEST'}),true)).status,200);
   assert.equal((await systemProjects(req({action:'update',...fields,id:created,revision:1}),true)).status,409);
   assert.equal((await systemProjects(req({action:'delete',id:created,revision:2,confirmation:'wrong'}),true)).status,400);
   assert.equal((await systemProjects(req({action:'delete',id:created,revision:2,confirmation:'Edited API TEST'}),true)).status,200);
   assert.equal((await systemProjects(req({action:'restore',id:created,revision:3}),true)).status,200);
   const result=await systemProjects(req());assert.equal(result.status,200);assert.equal((await result.json()).projects.find((p:{id:string})=>p.id===created).revision,4);
  });
 }finally{
  globalThis.fetch=originalFetch;
  await sql.begin(async tx=>{if(created){await tx`delete from adminpoint.enabled_modules where project_id=${created}`;await tx`delete from adminpoint.audit_logs where project_id=${created}`;await tx`delete from adminpoint.projects where id=${created}`;}await tx`delete from adminpoint.administrators where user_id in(${system},${reader})`;await tx`delete from adminpoint.organizations where id=${org}`;await tx`delete from adminpoint.profiles where id in(${system},${reader})`;if(authTableCreated)await tx`drop table auth.users`;if(authSchemaCreated)await tx`drop schema auth`;});
  await sql.end();const {database}=await import('../src/lib/server/database');await database()?.end();
 }
});
