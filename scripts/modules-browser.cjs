// Local synthetic fixture only; restores module activation and signs out. No remote business writes.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'/tmp/adminova-browser-check/node_modules/playwright');
const assert=require('node:assert/strict');
const base=process.env.MODULE_BROWSER_URL||'http://127.0.0.1:3042';
if(!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw Error('Local test only.');
(async()=>{let browser,context,project,original;let stage='launch';try{
 const server=process.env.HTTPS_PROXY||process.env.https_proxy;
 browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,proxy:server?{server,bypass:'127.0.0.1,localhost'}:undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 context=await browser.newContext({viewport:{width:1440,height:1000}});const page=await context.newPage();
 stage='login';await page.goto(base+'/login');await page.getByLabel('E-mail adresa').fill(process.env.SUPABASE_TEST_USER_B_EMAIL);await page.getByLabel('Lozinka',{exact:true}).fill(process.env.SUPABASE_TEST_USER_B_PASSWORD);await page.getByRole('button',{name:'Prijavi se',exact:true}).click();await page.waitForURL('**/workspace');
 await page.locator('a.project-card').first().click();await page.waitForURL('**/workspace?project=*');project=new URL(page.url()).searchParams.get('project');
 const endpoint=base+'/api/v1/projects/'+project;
 stage='registry';const info=await context.request.get(endpoint+'/modules');assert.equal(info.status(),200);const data=await info.json();assert.equal(data.canManage,true);original=data.modules.find(m=>m.code==='documents').enabled;
 await page.getByRole('link',{name:'Upravljaj modulima',exact:true}).click();await page.getByRole('heading',{name:'Moduli projekta'}).waitFor();await page.getByRole('heading',{name:'Narudžbe',exact:true}).waitFor();const planned=page.locator('section').filter({has:page.getByRole('heading',{name:'Narudžbe',exact:true})});assert.equal(await planned.getByRole('button').count(),0);
 const docs=page.locator('section').filter({has:page.getByRole('heading',{name:'Dokumenti',exact:true})});
 if(!original){await docs.getByRole('button',{name:'Uključi modul',exact:true}).click();await docs.getByRole('button',{name:'Isključi modul',exact:true}).waitFor();}
 stage='documents';await page.getByRole('button',{name:'Dokumenti',exact:true}).click();await page.getByRole('heading',{name:'Pretraživanje datoteka'}).waitFor();await page.getByRole('heading',{name:'Prenesi dokument'}).waitFor();assert.equal((await context.request.get(endpoint+'/documents')).status(),200);
 stage='request boundaries';assert.equal((await context.request.post(endpoint+'/modules',{headers:{Origin:'https://foreign.invalid'},data:{code:'documents',enabled:false}})).status(),403);
 assert.equal((await context.request.post(endpoint+'/documents',{headers:{Origin:'https://foreign.invalid','Content-Type':'text/plain','x-file-name':'blocked.txt'},data:'synthetic'})).status(),403);
 assert.equal((await context.request.get(endpoint+'/documents',{headers:{Authorization:'Bearer invalid'}})).status(),401);
 assert.equal((await context.request.post(endpoint+'/modules',{headers:{Origin:base},data:{code:'orders',enabled:true}})).status(),409);
 assert.equal((await context.request.get(base+'/api/v1/projects/00000000-0000-4000-8000-000000000001/documents')).status(),404);
 stage='mobile';await page.setViewportSize({width:390,height:844});await page.screenshot({path:'/tmp/adminova-documents-mobile.png',fullPage:true});const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);if(overflow)console.log('Overflow boxes:',await page.evaluate(()=>[...document.querySelectorAll('main *')].map(e=>({tag:e.tagName,cls:typeof e.className==='string'?e.className:'',width:e.getBoundingClientRect().width,right:e.getBoundingClientRect().right})).filter(e=>e.right>innerWidth+1).slice(0,10)));assert.equal(overflow,false);
 stage='disable module';const off=await context.request.post(endpoint+'/modules',{headers:{Origin:base},data:{code:'documents',enabled:false}});assert.equal(off.status(),200);assert.equal((await context.request.get(endpoint+'/documents')).status(),404);const hidden=await context.request.get(base+'/workspace?project='+project+'&view=documents');assert.equal(hidden.status(),404);
 console.log('Module catalogue, planned-module refusal, actual toggle, document UI, disabled URL/API, cookie CSRF, invalid Bearer and mobile layout passed. No files uploaded.');
 }catch(error){console.log('Module browser test failed:',stage,error.name);process.exitCode=1;}
 finally{if(context&&project&&original!==undefined){try{const r=await context.request.post(base+'/api/v1/projects/'+project+'/modules',{headers:{Origin:base},data:{code:'documents',enabled:original}});assert.equal(r.status(),200);console.log('Original module activation restored.');}catch{console.log('Module activation restore failed.');process.exitCode=1;}}if(context)try{await context.request.post(base+'/api/auth/logout?format=json',{headers:{Origin:base},data:{}});}catch{}if(browser)await browser.close();}
})();
