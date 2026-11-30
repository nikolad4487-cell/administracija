// Uses existing synthetic accounts only. No signup, invitations or service-role key.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const config=JSON.parse(await readFile(new URL('../tests/support/live-storage-fixture.json',import.meta.url),'utf8'));
const required=['NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY','SUPABASE_TEST_USER_A_EMAIL','SUPABASE_TEST_USER_A_PASSWORD','SUPABASE_TEST_USER_B_EMAIL','SUPABASE_TEST_USER_B_PASSWORD'];
const missing=required.filter(k=>!process.env[k]);
if(missing.length){console.error('Nedostaju sigurne varijable: '+missing.join(', '));process.exit(1);}
const base=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
if(base.protocol!=='https:')throw new Error('Potreban je HTTPS Supabase URL.');
const apiKey=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
async function request(path,token,init={}) {
 const headers=new Headers(init.headers);headers.set('apikey',apiKey);if(token)headers.set('authorization','Bearer '+token);
 return fetch(new URL(path,base),{...init,headers,redirect:'error',signal:AbortSignal.timeout(15000)});
}
async function login(f) {
 const response=await request('/auth/v1/token?grant_type=password',null,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:process.env[`SUPABASE_TEST_USER_${f.label}_EMAIL`],password:process.env[`SUPABASE_TEST_USER_${f.label}_PASSWORD`]})});
 assert.equal(response.status,200,`Prijava ${f.label} nije uspjela.`);
 const session=await response.json();assert.equal(session.user?.id,f.user,`UID korisnika ${f.label} se razlikuje.`);assert.ok(session.access_token);return session.access_token;
}
const path=f=>`${f.organization}/${f.project}/${f.storageKey}`;
const bucket='adminpoint-documents';
function denied(response,label){assert.ok(!response.ok&&[400,401,403,404].includes(response.status),label);}
async function signed(token,f,seconds=60) {
 const r=await request(`/storage/v1/object/sign/${bucket}/${path(f)}`,token,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({expiresIn:seconds})});
 assert.equal(r.status,200,'Ovlasteno potpisivanje nije uspjelo.');
 const data=await r.json();assert.equal(typeof data.signedURL,'string');
 const url=new URL('/storage/v1'+data.signedURL,base);assert.equal(url.origin,base.origin);return url;
}
async function download(url){return fetch(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});}
let stage='prijava korisnika A';
try {
 const [a,b]=config.fixtures;const tokenA=await login(a);stage='prijava korisnika B';const tokenB=await login(b);
 console.log('Prijava dvaju testnih korisnika i podudaranje UID-a: prošli.');
 stage='prijenos i preuzimanje A';
 const uploaded=await request(`/storage/v1/object/${bucket}/${path(a)}`,tokenA,{method:'POST',headers:{'content-type':'text/plain','x-upsert':'false'},body:config.payload});
 if(!uploaded.ok){let code;try{code=(await uploaded.json()).statusCode;}catch{}assert.ok(uploaded.status===409||String(code)==='409','Upload A nije uspio.');}
 const url=await signed(tokenA,a);const content=await download(url);assert.equal(content.status,200);assert.equal(await content.text(),config.payload);
 console.log('Upload A i identični preuzeti sintetički bajtovi: prošli.');
 stage='izolacija organizacija i modula';
 const cross=await request(`/storage/v1/object/sign/${bucket}/${path(a)}`,tokenB,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({expiresIn:60})});denied(cross,'B smije pristupiti dokumentu A.');
 const uploadB=await request(`/storage/v1/object/${bucket}/${path(b)}`,tokenB,{method:'POST',headers:{'content-type':'text/plain','x-upsert':'false'},body:config.payload});denied(uploadB,'Isključeni modul B dopušta upload.');
 const publicRead=await request(`/storage/v1/object/public/${bucket}/${path(a)}`,null);denied(publicRead,'Privatni objekt je javno dostupan.');
 console.log('Pristup B dokumentu A, upload s ugašenim modulom i javni URL: odbijeni.');
 stage='istek potpisane poveznice';
 const short=await signed(tokenA,a,1);
 await new Promise(resolve=>setTimeout(resolve,3000));
 const expired=await download(short);denied(expired,'Istekla poveznica još radi.');
 console.log('Istek kratke potpisane poveznice: potvrđen. Live Storage test prošao.');
 console.log('Sintetički objekt A zadržan je privatno, metadata je pending za izravni Storage test.');
 if(process.env.APP_TEST_URL) {
  stage='Next.js projektni API';
  const app=new URL(process.env.APP_TEST_URL);assert.equal(app.protocol,'https:');
  const appRequest=(path,token,init={})=>fetch(new URL(path,app),{...init,headers:{...init.headers,authorization:'Bearer '+token},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
  for(const [fixture,token,foreign] of [[a,tokenA,b],[b,tokenB,a]]) {
   const response=await appRequest('/api/v1/projects',token);assert.equal(response.status,200,'Projektni API nije dostupan.');
   const result=await response.json();assert.ok(result.projects?.some(p=>p.id===fixture.project),'Projekt nije dostupan; provjerite Vercel DATABASE_URL, CENTRAL_APP_HOSTS i članstvo.');
   assert.ok(!result.projects.some(p=>p.id===foreign.project),'Tuđi projekt vidljiv je u API-ju.');
  }
  stage='Next.js upload i finalizacija';
  const uploaded=await appRequest(`/api/v1/projects/${a.project}/documents`,tokenA,{method:'POST',headers:{'content-type':'text/plain','x-file-name':'deployment-smoke.txt'},body:config.payload});
  assert.equal(uploaded.status,201,'Next.js upload nije uspio.');
  const created=await uploaded.json();assert.match(created.document?.id||'',/^[a-f0-9-]{36}$/i);
  stage='Next.js preuzimanje i izolacija';
  const endpoint=`/api/v1/projects/${a.project}/documents/${created.document.id}/download`;
  const sign=await appRequest(endpoint,tokenA,{method:'POST'});assert.equal(sign.status,200);
  const signed=await sign.json();assert.equal(signed.expiresIn,60);
  const signedUrl=new URL(signed.url);assert.equal(signedUrl.origin,base.origin);
  const bytes=await download(signedUrl);assert.equal(bytes.status,200);assert.equal(await bytes.text(),config.payload);
  denied(await appRequest(endpoint,tokenB,{method:'POST'}),'Next.js dopušta B pristup A dokumentu.');
  denied(await appRequest(`/api/v1/projects/${b.project}/documents`,tokenB,{method:'POST',headers:{'content-type':'text/plain','x-file-name':'disabled.txt'},body:config.payload}),'Isključeni modul dopušta Next.js upload.');
  console.log('Objavljeni Next.js: izolacija projekata, upload/finalizacija, preuzimanje i zabrane: prošli. Jedan sintetički dokument ostaje za operatorsko čišćenje.');
 } else console.log('Next.js API nije testiran: APP_TEST_URL nije postavljen.');
} catch {console.error('Live Storage provjera nije prošla. Korak: '+stage+'. Provjerite postavke i pripremni SQL; tajne i odgovori servisa nisu ispisani.');process.exitCode=1;}
