// Existing synthetic accounts only. No emails, invitations, signup or password mutation.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const base=process.env.AUTH_TEST_URL||'http://127.0.0.1:3030';
const parsed=new URL(base);
if(!['127.0.0.1','localhost'].includes(parsed.hostname)&&process.env.ALLOW_TEST_SESSION_REVOCATION!=='1')throw new Error('Remote session revocation requires explicit test flag.');
function client(initial){
 const jar=new Map(initial);
 const send=async(path,init={})=>{
  const headers=new Headers(init.headers);headers.set('Cookie',[...jar].map(([k,v])=>k+'='+v).join('; '));
  if(init.method==='POST')headers.set('Origin',base);
  const response=await fetch(base+path,{...init,headers,redirect:'manual',signal:AbortSignal.timeout(15000)});
  for(const entry of response.headers.getSetCookie()){const [pair]=entry.split(';'),index=pair.indexOf('=');jar.set(pair.slice(0,index),pair.slice(index+1));}
  return response;
 };
 send.copy=()=>client(jar);send.token=()=>[...jar].find(([name])=>name.endsWith('ap360-session'))?.[1];return send;
}
const a=client(),b=client();let stage='login';
async function storageSign(token){
 const config=JSON.parse(await readFile(new URL('../tests/support/live-storage-fixture.json',import.meta.url),'utf8')),a=config.fixtures.find(f=>f.label==='A');
 return fetch(new URL(`/storage/v1/object/sign/adminpoint-documents/${a.organization}/${a.project}/${a.storageKey}`,process.env.NEXT_PUBLIC_SUPABASE_URL),{method:'POST',headers:{apikey:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({expiresIn:1}),redirect:'error',signal:AbortSignal.timeout(15000)});
}

try{
 for(const [label,c] of [['A',a],['B',b]]){const r=await c('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:process.env[`SUPABASE_TEST_USER_${label}_EMAIL`],password:process.env[`SUPABASE_TEST_USER_${label}_PASSWORD`]})});assert.equal(r.status,200);assert.ok(r.headers.getSetCookie().some(c=>c.includes('refresh=')&&c.includes('HttpOnly')));}
 console.log('Both synthetic accounts sign in with HttpOnly refresh cookies.');
 stage='workspace and profile';
 assert.equal((await a('/workspace')).status,200);
 const original=(await (await a('/api/workspace/profile')).json()).profile.display_name;
 const write=await a('/api/workspace/profile',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({display_name:'AdmiNova session test'})});assert.equal(write.status,200);
 assert.equal((await (await a('/api/workspace/profile')).json()).profile.display_name,'AdmiNova session test');
 assert.equal((await a('/api/workspace/profile',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({display_name:original})})).status,200);
 stage='refresh';assert.equal((await a('/api/auth/refresh',{method:'POST'})).status,200);assert.equal((await a('/api/workspace/profile')).status,200);
 console.log('Workspace, self-profile save/restore and real Supabase token refresh passed.');
 const stale=a.copy();
 if(process.env.VERIFY_STORAGE_REVOCATION==='1'){stage='direct Storage before revocation';assert.equal((await storageSign(stale.token())).status,200);}
 stage='global session revocation';assert.equal((await a('/api/auth/logout?scope=global&format=json',{method:'POST'})).status,200);
 assert.equal((await a('/api/workspace/profile')).status,401);assert.equal((await a('/api/auth/refresh',{method:'POST'})).status,401);
 assert.equal((await stale('/api/workspace/profile')).status,401);assert.equal((await stale('/api/auth/refresh',{method:'POST'})).status,401);
 assert.equal((await b('/api/workspace/profile')).status,200);
 if(process.env.VERIFY_STORAGE_REVOCATION==='1'){stage='direct Storage after revocation';const response=await storageSign(stale.token());assert.ok([400,401,403,404].includes(response.status));console.log('Direct Supabase Storage rejects the revoked app JWT.');}
 stage='local logout';assert.equal((await b('/api/auth/logout?format=json',{method:'POST'})).status,200);assert.equal((await b('/api/workspace/profile')).status,401);
 console.log('Global A revocation does not revoke B; local B logout passed. No passwords were changed.');
}catch{console.error('Auth test failed at: '+stage+'. No credentials or tokens printed.');process.exitCode=1;}
