// Existing synthetic fixtures only. Creates one private smoke-test document; no real customer data, email or payment.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
const base=process.env.MODULE_TEST_URL;
if(!base||new URL(base).protocol!=='https:'||process.env.ALLOW_TEST_DOCUMENT_UPLOAD!=='1')throw Error('Explicit HTTPS test target and document-upload flag required.');
const fixtures=JSON.parse(await readFile(new URL('../tests/support/live-storage-fixture.json',import.meta.url),'utf8')).fixtures;
function client(){const jar=new Map();return async(path,body,extra={})=>{
 const method=body===undefined?'GET':'POST',headers={Origin:base,Cookie:[...jar].map(([k,v])=>k+'='+v).join('; '),...(body===undefined?{}:{'Content-Type':'application/json'}),...extra};
 const r=await fetch(base+path,{method,headers,body:body===undefined?undefined:typeof body==='string'?body:JSON.stringify(body),redirect:'manual',signal:AbortSignal.timeout(15000)});
 for(const line of r.headers.getSetCookie()){const pair=line.split(';')[0],i=pair.indexOf('=');jar.set(pair.slice(0,i),pair.slice(i+1));}return r;
};}
const a=client(),b=client(),[fa,fb]=fixtures;
let stage='login';
try{
 for(const [fixture,c] of [[fa,a],[fb,b]]){const r=await c('/api/auth/login',{email:process.env[`SUPABASE_TEST_USER_${fixture.label}_EMAIL`],password:process.env[`SUPABASE_TEST_USER_${fixture.label}_PASSWORD`]});assert.equal(r.status,200);assert.ok(!(await r.json()).mfaRequired,'Existing MFA requires manual testing; refusing to alter it.');}
 stage='deployment readiness';const endpoint='/api/v1/projects/'+fa.project;let catalogue;
 for(let attempt=0;attempt<6;attempt++){const r=await a(endpoint+'/modules');if(r.status===200){catalogue=await r.json();break;}assert.ok([404,503].includes(r.status));console.log('Module deployment not ready yet.');await new Promise(resolve=>setTimeout(resolve,15000));}
 assert.ok(catalogue);assert.ok(catalogue.modules.length>=37);assert.equal(catalogue.modules.find(m=>m.code==='documents').status,'available');assert.ok(['planned','available'].includes(catalogue.modules.find(m=>m.code==='formapoint').status));
 stage='module scope and permissions';assert.equal((await b(endpoint+'/modules')).status,404);assert.equal((await a(endpoint+'/modules',{code:'orders',enabled:true})).status,catalogue.canManage?409:403);
 if(!catalogue.canManage)assert.equal((await a(endpoint+'/modules',{code:'documents',enabled:true})).status,403);
 console.log('Live module catalogue and project/role isolation passed.');
 stage='cookie upload';const filename='module-cookie-smoke-'+randomUUID()+'.txt',payload='AdmiNova synthetic cookie document test.\n';
 const uploaded=await a(endpoint+'/documents',payload,{'Content-Type':'text/plain','x-file-name':filename});assert.equal(uploaded.status,201);const doc=(await uploaded.json()).document;assert.ok(doc.id);
 stage='listing and searching';const listing=await a(endpoint+'/documents?q='+encodeURIComponent(filename));assert.equal(listing.status,200);assert.ok((await listing.json()).documents.some(d=>d.id===doc.id&&d.filename===filename));
 assert.equal((await a(endpoint+'/documents?cursor=invalid')).status,400);
 stage='cookie download';const signed=await a(endpoint+'/documents/'+doc.id+'/download',{});assert.equal(signed.status,200);const url=new URL((await signed.json()).url);assert.equal(url.origin,new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin);assert.equal(url.searchParams.get('download'),filename);const downloaded=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000)});assert.equal(downloaded.status,200);assert.equal(await downloaded.text(),payload);
 console.log('Cookie upload, actual file listing/search, signed download and identical bytes passed. One synthetic private document retained for operator cleanup.');
 stage='document and request boundaries';assert.equal((await b(endpoint+'/documents')).status,404);assert.equal((await b(endpoint+'/documents/'+doc.id+'/download',{})).status,404);assert.equal((await b('/api/v1/projects/'+fb.project+'/documents')).status,404);
 assert.equal((await a(endpoint+'/documents',undefined,{Authorization:'Bearer invalid'})).status,401);
 for(const [path,body] of [[endpoint+'/modules',{code:'documents',enabled:true}],[endpoint+'/documents','blocked'],[endpoint+'/documents/'+doc.id+'/download',{}]])assert.equal((await a(path,body,{Origin:'https://foreign.invalid'})).status,403);
 stage='rendered views';const view=await a('/workspace?project='+fa.project+'&view=documents');assert.equal(view.status,200);assert.ok((await view.text()).includes('Pretraživanje datoteka'));assert.equal((await b('/workspace?project='+fb.project+'&view=documents')).status,404);
 console.log('Disabled/foreign documents, cross-origin mutations, invalid Bearer and project views passed. No emails or passwords changed.');
}catch{console.error('Live module test failed at: '+stage+'. No credentials, URLs or response bodies printed.');process.exitCode=1;}
finally{for(const c of [a,b])try{await c('/api/auth/logout?format=json',{});}catch{}}
