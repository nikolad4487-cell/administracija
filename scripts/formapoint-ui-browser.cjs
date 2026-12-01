// Original admin UI against a synthetic gateway fixture. Never calls live source business APIs.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'/tmp/adminova-browser-check/node_modules/playwright');
const assert=require('node:assert/strict');
const base=process.env.FORMAPOINT_UI_BROWSER_URL||'http://127.0.0.1:3045',project='cba6b7cd-5090-4576-9f4e-0400c388c6da',uid='58f32a0b-f52a-4b36-8602-6b040632b29a';
if(!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw Error('Local synthetic UI test only.');
const map=require('../docs/formapoint-feature-map.json');
(async()=>{let browser,stage='launch';try{
 browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage(),errors=[],writes=[],chunks=[];let uploadLength=0;
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')console.log('Synthetic UI console:',m.text().slice(0,600));});
 await page.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.origin!==base)return route.abort();
  if(!url.pathname.includes('/formapoint/bridge'))return route.continue();
  assert.equal(request.headers().authorization,undefined,'SDK compatibility marker must not be sent as an actual credential');
  if(url.pathname.includes('/uploads')){
   if(url.pathname.endsWith('/uploads')){uploadLength=JSON.parse(request.postData()).length;return route.fulfill({status:201,contentType:'application/json',body:JSON.stringify({id:'44444444-4444-4444-8444-444444444444'})});}
   if(url.searchParams.has('part')){chunks.push(request.postDataBuffer());return route.fulfill({status:204});}
   return route.fulfill({status:200,contentType:'application/json',body:'{}'});
  }
  let value=[];
  if(url.pathname.endsWith('/session'))value={user:{id:uid,email:'synthetic@example.invalid',aud:'authenticated',role:'authenticated',created_at:'2026-01-01',email_confirmed_at:'2026-01-01',app_metadata:{},user_metadata:{}},expiresAt:new Date(Date.now()+3600000).toISOString()};
  else{
   const path=url.searchParams.get('path')||'',upstream=new URL(path,'https://source.invalid'),table=upstream.pathname.split('/').pop();
   if(table==='user_roles')value=[{user_id:uid,role:'ADMIN'}];
   else if(table==='profiles')value=request.headers().accept?.includes('object')?{id:uid,first_name:'Synthetic',last_name:'User'}:[{id:uid,first_name:'Synthetic',last_name:'User'}];
   else if(table==='services')value=[{id:uid,category_id:'33333333-3333-4333-8333-333333333333',name:'Synthetic service',category:'Synthetic category',category_slug:'synthetic',slug:'synthetic-service',description:'Synthetic description for transport testing.',icon:'FileText',price_cents:1234,unit_label:'zadatak',delivery_days:3,revisions:1,split_enabled:false,split_min_cents:10000,active:true,popular:false,included:[],excluded:[],packages_enabled:false,packages:[],created_at:'2026-01-01'}];
   else if(table==='orders')value=[{id:uid,user_id:uid,number:'SYNTHETIC',title:'Synthetic order',description:'Synthetic order transport test.',status:'received',total_cents:1000,paid_cents:0,payment_model:'full',payment_method:'bank',due_at:null,created_at:'2026-01-01'}];
   else if(table==='site_settings')value={id:true,platform_name:'FormaPoint TEST',stripe_enabled:false,bank_enabled:false,aircash_enabled:false,maintenance:false,policies_approved:false,payment_icons:{}};
   else if(table==='business_settings')value={id:true,legal_name:'Synthetic TEST',address:'',contact_email:'',tax_status:'',notification_email:''};
   else if(table==='admin_summary')value={users:0,messages_month:0,inquiries_week:0,revenue_month:0};
   else if(table==='admin_users'||table==='personal_promotion_summary')value=[];
   else if(table==='price_schedule_health')value={worker_ready:false,changes:[]};
   else if(upstream.pathname.includes('/rpc/'))value=[];
   else if(path.includes('/functions/v1/'))value={email_configured:false,invites_available:true,schema_ready:true};
   else if(table==='service_categories')value=[{id:'33333333-3333-4333-8333-333333333333',name:'Synthetic category',slug:'synthetic',created_at:'2026-01-01'}];
   if(['POST','PATCH','DELETE','PUT'].includes(request.method())&&!upstream.pathname.includes('/rpc/'))writes.push({path,method:request.method(),body:request.postData()});
  }
  return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(value),headers:{'Content-Range':'0-0/0'}});
 });
 stage='embedded frame';await page.goto(base+'/login');await page.evaluate(({project})=>{document.body.innerHTML='';const iframe=document.createElement('iframe');iframe.title='FormaPoint test frame';iframe.style='width:100%;height:900px;border:0';iframe.src='/formapoint-ui/index.html?project='+project+'#/admin';document.body.append(iframe);},{project});
 const handle=page.frameLocator('iframe'),frame=()=>page.frames().find(f=>f.url().includes('/formapoint-ui/'));
 await handle.locator('h1').first().waitFor({timeout:30000});
 for(const row of map.routes){stage=row.route;const path=row.route.replace(':id',uid);await frame().evaluate(path=>{location.hash=path;},path);await frame().waitForFunction(path=>document.documentElement.dataset.formapointRoute===path,path);await handle.locator(row.route==='/admin/poruke/:id'?'h2':'h1').first().waitFor();await page.waitForTimeout(300);const text=await handle.locator('body').innerText();assert.ok(!text.includes('Dogodila se pogreška.'),row.route);assert.ok(!text.includes('Stranica nije pronađena'),row.route);}
 stage='new service form';await frame().evaluate(()=>{location.hash='/admin/usluge/nova';});await handle.getByRole('heading',{name:'Nova usluga',exact:true}).waitFor();await handle.locator('input[name=name]').waitFor();assert.equal(await handle.locator('input[name=name]').inputValue(),'','New service form must be blank');await handle.locator('input[name=name]').fill('Transport service');await handle.locator('input[name=slug]').fill('transport-service');await handle.locator('textarea[name=description]').fill('Synthetic form submission with exact cent conversion.');await handle.locator('select[name=category]').selectOption({label:'Synthetic category'});await handle.locator('input[name=price]').fill('12,34');await handle.getByRole('button',{name:'Spremi uslugu',exact:true}).click();await page.waitForTimeout(300);assert.ok(writes.some(w=>w.path.startsWith('/rest/v1/services')&&w.method==='POST'&&JSON.parse(w.body).price_cents===1234),'Original service form preserves integer cents');
 stage='category form';await frame().evaluate(()=>{location.hash='/admin/kategorije';});await handle.getByRole('heading',{name:'Kategorije',exact:true}).waitFor();await handle.locator('input[name=name]').first().fill('Transport TEST');await handle.locator('input[name=slug]').first().fill('transport-test');await handle.getByRole('button',{name:'Dodaj kategoriju',exact:true}).click();await page.waitForTimeout(300);assert.ok(writes.some(w=>w.path.startsWith('/rest/v1/service_categories')&&w.method==='POST'&&JSON.parse(w.body).slug==='transport-test'),'Original category form calls real bridge protocol');
 stage='5 MiB multipart transport';await frame().evaluate(async()=>{const f=new FormData();f.append('file',new File([new Uint8Array(5*1024*1024).fill(37)],'synthetic.bin'));const r=await fetch('https://heseilggogbtmqeuwlku.supabase.co/functions/v1/upload',{method:'POST',body:f});if(!r.ok)throw Error('Transport failed');});assert.equal(chunks.length,2);assert.ok(chunks.every(c=>c.length<=3*1024*1024));assert.equal(chunks.reduce((sum,c)=>sum+c.length,0),uploadLength);assert.ok(Buffer.concat(chunks).includes(Buffer.alloc(1024,37)));
 stage='mobile';await page.setViewportSize({width:390,height:844});await frame().evaluate(()=>{location.hash='/admin/usluge';});await handle.locator('h1').first().waitFor();await page.waitForTimeout(300);await page.screenshot({path:'/tmp/adminova-full-formapoint-mobile.png',fullPage:true});
 const storage=await frame().evaluate(()=>JSON.stringify(localStorage));assert.ok(!storage.includes('access_token'));assert.equal(errors.length,0,'Uncaught source UI errors: '+errors.join('; '));
 console.log('All 27 original admin routes, service/category forms and 5 MiB chunk transport mounted inside an actual same-origin iframe; mobile, credential-free SDK transport and source UI error checks passed. Synthetic backend only.');
 await context.close();
 }catch(error){console.log('Native UI browser test failed:',stage,error.name,String(error.message).slice(0,200));process.exitCode=1;}
 finally{if(browser)await browser.close();}
})();
