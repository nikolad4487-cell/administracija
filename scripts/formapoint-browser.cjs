// Local synthetic AdmiNova fixture; never submits FormaPoint credentials or reads its live business data.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'/tmp/adminova-browser-check/node_modules/playwright');
const postgres=require('postgres').default;const {randomUUID}=require('node:crypto');const assert=require('node:assert/strict');
const base=process.env.FORMAPOINT_BROWSER_URL||'http://127.0.0.1:3044';
if(!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw Error('Local test only.');
const sql=postgres('postgres://postgres@127.0.0.1:55432/adminpoint_sqleditor_test',{max:1,onnotice:()=>{}});
const fixture=require('../tests/support/live-storage-fixture.json').fixtures.find(f=>f.label==='B');
const org=randomUUID(),project=randomUUID(),role=randomUUID();let browser,context,stage='fixture';
(async()=>{try{
 await sql.begin(async tx=>{
  await tx`insert into adminpoint.organizations(id,name) values(${org},'Synthetic connector TEST')`;
  await tx`insert into adminpoint.projects(id,organization_id,name,mode) values(${project},${org},'FormaPoint connector TEST','adapter')`;
  await tx`insert into adminpoint.roles(id,organization_id,project_id,name) values(${role},${org},${project},'Synthetic manager')`;
  await tx`insert into adminpoint.role_permissions(organization_id,project_id,role_id,permission) values(${org},${project},${role},'project.read'),(${org},${project},${role},'project.manage')`;
  await tx`insert into adminpoint.memberships values(${org},${project},${fixture.user},${role},true)`;
  await tx`insert into adminpoint.integrations(organization_id,project_id,adapter,enabled,configuration) values(${org},${project},'formapoint',true,'{"source_origin":"https://heseilggogbtmqeuwlku.supabase.co","read_only":true}')`;
  await tx`insert into adminpoint.enabled_modules values(${org},${project},'formapoint',true)`;
 });
 stage='browser';const server=process.env.HTTPS_PROXY||process.env.https_proxy;
 browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,proxy:server?{server,bypass:'127.0.0.1,localhost'}:undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 context=await browser.newContext({viewport:{width:1440,height:1000}});const page=await context.newPage();
 stage='AdmiNova login';await page.goto(base+'/login');await page.getByLabel('E-mail adresa').fill(process.env.SUPABASE_TEST_USER_B_EMAIL);await page.getByLabel('Lozinka',{exact:true}).fill(process.env.SUPABASE_TEST_USER_B_PASSWORD);await page.getByRole('button',{name:'Prijavi se',exact:true}).click();await page.waitForURL('**/workspace');
 stage='connector view';await page.goto(base+'/workspace?project='+project);await page.getByRole('link',{name:'Otvori FormaPoint',exact:true}).click();await page.getByRole('heading',{name:'Prijava u FormaPoint',exact:true}).waitFor();await page.getByLabel('FormaPoint e-mail').waitFor();assert.equal(await page.getByLabel('FormaPoint lozinka').getAttribute('type'),'password');
 const endpoint=base+'/api/v1/projects/'+project+'/formapoint';const status=await context.request.get(endpoint);assert.equal(status.status(),200);assert.equal((await status.json()).connected,false);
 stage='request boundaries';assert.equal((await context.request.get(endpoint+'?resource=orders')).status(),401);
 assert.equal((await context.request.post(endpoint,{headers:{Origin:'https://foreign.invalid'},data:{action:'connect',email:'synthetic@example.invalid',password:'synthetic'}})).status(),403);
 assert.equal((await context.request.get(endpoint,{headers:{Authorization:'Bearer invalid'}})).status(),401);
 assert.equal((await context.request.get(base+'/api/v1/projects/'+randomUUID()+'/formapoint')).status(),404);
 stage='mobile';await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);await page.screenshot({path:'/tmp/adminova-formapoint-connect-mobile.png',fullPage:true});
 stage='disabled module';const off=await context.request.post(base+'/api/v1/projects/'+project+'/modules',{headers:{Origin:base},data:{code:'formapoint',enabled:false}});assert.equal(off.status(),200);assert.equal((await context.request.get(endpoint)).status(),404);assert.equal((await context.request.get(base+'/workspace?project='+project+'&view=formapoint')).status(),404);
 console.log('FormaPoint login UI, project gate, missing source session, CSRF, invalid Bearer, disabled module URL/API and mobile layout passed. No source credentials submitted.');
 }catch(error){console.log('FormaPoint browser check failed:',stage,error.name);process.exitCode=1;}
 finally{
  if(context)try{await context.request.post(base+'/api/auth/logout?format=json',{headers:{Origin:base},data:{}});}catch{}if(browser)await browser.close();
  try{await sql.begin(async tx=>{await tx`delete from adminpoint.formapoint_sessions where project_id=${project}`;await tx`delete from adminpoint.enabled_modules where project_id=${project}`;await tx`delete from adminpoint.integrations where project_id=${project}`;await tx`delete from adminpoint.memberships where project_id=${project}`;await tx`delete from adminpoint.role_permissions where project_id=${project}`;await tx`delete from adminpoint.roles where project_id=${project}`;await tx`delete from adminpoint.audit_logs where project_id=${project}`;await tx`delete from adminpoint.projects where id=${project}`;await tx`delete from adminpoint.organizations where id=${org}`;});console.log('Synthetic local connector fixture removed.');}catch{console.log('Local fixture cleanup failed.');process.exitCode=1;}await sql.end();
 }
})();
