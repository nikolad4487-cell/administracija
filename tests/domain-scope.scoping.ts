import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import postgres from 'postgres';
import {scopedProject,scopedProjects,publicLoginBranding} from '../src/lib/server/project-scope';
const url=process.env.TEST_DATABASE_URL;
if(!url||!new URL(url).pathname.endsWith('_test'))throw new Error('Potreban je zasebni TEST_DATABASE_URL s nastavkom _test.');
const sql=postgres(url,{max:1,onnotice:()=>{}});
test('project domain scope and RLS against PostgreSQL',async t=>{
 const original=process.env.CENTRAL_APP_HOSTS;
 try{await sql.begin(async tx=>{
  const user=randomUUID(),org=randomUUID(),p=randomUUID(),q=randomUUID(),role=randomUUID();
  await tx`insert into adminpoint.profiles(id,display_name) values(${user},'Domain synthetic user')`;
  await tx`insert into adminpoint.organizations(id,name) values(${org},'Domain test')`;
  await tx`insert into adminpoint.projects(id,organization_id,name) values(${p},${org},'Allowed'),(${q},${org},'Not assigned')`;
  await tx`insert into adminpoint.roles(id,organization_id,project_id,name) values(${role},${org},${p},'Reader')`;
  await tx`insert into adminpoint.role_permissions values(${org},${p},${role},'project.read')`;
  await tx`insert into adminpoint.memberships values(${org},${p},${user},${role},true)`;
  await tx`insert into adminpoint.domains(organization_id,project_id,hostname,verified_at,active) values(${org},${p},'active.test.example',now(),true),(${org},${q},'foreign.test.example',now(),true),(${org},${p},'pending.test.example',null,false),(${org},${p},'inactive.test.example',now(),false)`;
  await tx`select set_config('adminpoint.user_id',${user},true)`;await tx`set local role adminpoint_user`;
  process.env.CENTRAL_APP_HOSTS='central.test.example';
  await t.test('central domain only lists assigned projects',async()=>{assert.deepEqual((await scopedProjects(tx,new Request('https://central.test.example'))).map(r=>r.id),[p]);});
  await t.test('deployment adapter HTTP Host is respected without forwarding headers',async()=>{assert.equal((await scopedProject(tx,new Request('https://localhost',{headers:{host:'active.test.example','x-forwarded-host':'foreign.test.example'}}),p))?.id,p);});
  await t.test('verified domain resolves allowed project',async()=>{assert.equal((await scopedProject(tx,new Request('https://active.test.example'),p))?.id,p);});
  await t.test('unknown, unverified and inactive domains denied',async()=>{for(const host of ['unknown.test.example','pending.test.example','inactive.test.example'])assert.equal(await scopedProject(tx,new Request('https://'+host),p),undefined);});
  await t.test('project ID and forwarded hostname cannot switch domain',async()=>{assert.equal(await scopedProject(tx,new Request('https://foreign.test.example',{headers:{'x-forwarded-host':'active.test.example'}}),p),undefined);assert.equal(await scopedProject(tx,new Request('https://active.test.example'),q),undefined);});
  await t.test('verified domain does not grant membership',async()=>{assert.equal((await scopedProjects(tx,new Request('https://foreign.test.example'))).length,0);});
  await t.test('public login branding only resolves verified active domains',async()=>{
   await tx`reset role`;
   await tx`update adminpoint.projects set login_branding='{"title":"Testni ured","accent":"#345678","private":"must not render"}' where id=${p}`;
   assert.equal((await publicLoginBranding(tx,'active.test.example'))?.name,'Allowed');
   for(const host of ['unknown.test.example','pending.test.example','inactive.test.example'])assert.equal(await publicLoginBranding(tx,host),undefined);
   await tx`update adminpoint.projects set status='archived' where id=${p}`;
   assert.equal(await publicLoginBranding(tx,'active.test.example'),undefined);
   await tx`update adminpoint.projects set status='active' where id=${p}`;
   await tx`set local role adminpoint_user`;
  });
  await t.test('membership revocation immediately removes domain access',async()=>{await tx`reset role`;await tx`update adminpoint.memberships set active=false where user_id=${user}`;await tx`set local role adminpoint_user`;assert.equal(await scopedProject(tx,new Request('https://active.test.example'),p),undefined);});
  throw new Error('rollback_domain_scope');
 }).catch(e=>{if(e.message!=='rollback_domain_scope')throw e;});}
 finally{if(original===undefined)delete process.env.CENTRAL_APP_HOSTS;else process.env.CENTRAL_APP_HOSTS=original;await sql.end();}
});
