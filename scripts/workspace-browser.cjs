// Optional local visual check. Requires Playwright 1.65.1 and installed Chromium.
// Credentials are read from runtime variables; never printed or written into the script.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'/tmp/adminova-browser-check/node_modules/playwright');
const base=process.env.WORKSPACE_BROWSER_URL||'http://127.0.0.1:3033';
if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw new Error('Local browser fixture only; use HTTP API live tests for deployment.');
(async()=>{
 let browser;let stage="launch";
 try{
  const proxyUrl=process.env.HTTPS_PROXY||process.env.https_proxy;
  const proxy=proxyUrl?{server:proxyUrl,bypass:[process.env.NO_PROXY||process.env.no_proxy||'','127.0.0.1','localhost'].filter(Boolean).join(',')}:undefined;
  browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,proxy,args:['--no-sandbox','--disable-dev-shm-usage']});
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  const page=await context.newPage();
  stage='load_login';
  const response=await page.goto(base+'/login',{waitUntil:'networkidle'});
  if(response.status()!==200){console.log('Login page HTTP status:',response.status());throw new Error('login_page_unavailable');}
  stage='credentials';
  await page.getByLabel('E-mail adresa').fill(process.env.SUPABASE_TEST_USER_B_EMAIL);
  await page.getByLabel('Lozinka',{exact:true}).fill(process.env.SUPABASE_TEST_USER_B_PASSWORD);
  stage='submit';
  await page.getByRole('button',{name:'Prijavi se',exact:true}).click();
  stage='workspace';
  await page.waitForURL('**/workspace',{timeout:30000});
  await page.getByRole('heading',{name:'Pregled projekata'}).waitFor();
  await page.getByRole('heading',{name:process.env.WORKSPACE_EXPECT_PROJECT||'Razvojni projekt',exact:true}).waitFor();
  if(await page.getByRole('heading',{name:'Storage TEST A',exact:true}).count())throw new Error('foreign_project_visible');
  await page.screenshot({path:'/tmp/adminova-workspace-desktop.png',fullPage:true});
  console.log('Desktop: login and own-project workspace rendered.');
  stage='project navigation';
  const card=page.getByRole('link').filter({has:page.getByRole('heading',{name:process.env.WORKSPACE_EXPECT_PROJECT||'Razvojni projekt',exact:true})});
  await card.click();await page.waitForURL('**/workspace?project=*');
  await page.getByRole('heading',{name:process.env.WORKSPACE_EXPECT_PROJECT||'Razvojni projekt',exact:true}).waitFor();
  await page.getByRole('heading',{name:'Podaci projekta',exact:true}).waitFor();
  await page.getByRole('button',{name:'Otvori obavijesti',exact:true}).click();
  await page.getByRole('heading',{name:'Obavijesti',exact:true}).waitFor();
  await page.getByRole('button',{name:'Projekt',exact:true}).click();
  await page.getByRole('link',{name:'Svi projekti',exact:true}).click();await page.waitForURL('**/workspace');
  await page.getByRole('heading',{name:'Pregled projekata'}).waitFor();
  await page.goBack();await page.getByRole('heading',{name:'Podaci projekta',exact:true}).waitFor();
  await page.goForward();await page.getByRole('heading',{name:'Pregled projekata'}).waitFor();
  console.log('Desktop: project opens its own view; notifications, return and browser back/forward work.');

  await page.getByRole('button',{name:'Moj profil',exact:true}).click();
  await page.getByLabel('Ime za prikaz').waitFor();
  await page.getByLabel('Izgled',{exact:true}).selectOption('dark');
  if(await page.locator('html').getAttribute('data-theme')!=='dark')throw new Error('theme_not_changed');
  await page.getByRole('button',{name:'Obavijesti',exact:true}).click();
  await page.getByRole('heading',{name:'Nema obavijesti'}).waitFor();
  console.log('Desktop: profile, dark theme and real notification empty state rendered.');
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'Pregled',exact:true}).click();
  await page.getByRole('heading',{name:'Pregled projekata'}).waitFor();
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1);
  if(overflow){
   await page.screenshot({path:'/tmp/adminova-workspace-mobile-overflow.png',fullPage:true});
   console.log('Mobile overflow elements:',JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('body *')].map(e=>({tag:e.tagName,cls:typeof e.className==='string'?e.className:'',width:e.getBoundingClientRect().width,right:e.getBoundingClientRect().right})).filter(e=>e.right>window.innerWidth+1).slice(0,12))));
   throw new Error('mobile_horizontal_overflow');
  }
  await page.getByRole('link').filter({has:page.getByRole('heading',{name:process.env.WORKSPACE_EXPECT_PROJECT||'Razvojni projekt',exact:true})}).click();
  await page.getByRole('heading',{name:'Podaci projekta',exact:true}).waitFor();
  if(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1))throw new Error('mobile_project_overflow');
  await page.getByRole('link',{name:'Svi projekti',exact:true}).click();
  await page.getByRole('heading',{name:'Pregled projekata'}).waitFor();
  await page.getByRole('button',{name:'Promijeni izgled',exact:true}).click();
  await page.screenshot({path:'/tmp/adminova-workspace-mobile.png',fullPage:true});
  await page.getByRole('button',{name:'Moj profil',exact:true}).click();
  await page.getByLabel('Ime za prikaz').waitFor();
  console.log('Mobile: accessible navigation, theme action and no document overflow passed.');
  await page.getByRole('button',{name:'Odjavi se',exact:true}).click();
  await page.waitForURL('**/login');
  await context.close();
 }catch(error){console.log('Browser check not completed; stage:',stage,'category:',error.name,'network:',String(error.message).match(/net::[A-Z_]+/)?.[0]||'none');if(stage==='launch')console.log(String(error.message).split('\n')[0].replace(/https?:\/\/[^\s)]+/g,'[url]').slice(0,200));process.exitCode=1;}
 finally{if(browser)await browser.close();}
})();
