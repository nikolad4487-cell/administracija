// Reversible TOTP test on existing synthetic accounts only. Never prints OTP seeds/codes/tokens.
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {readFile} from 'node:fs/promises';
const base=process.env.MFA_TEST_URL||'http://127.0.0.1:3035';
if(!['localhost','127.0.0.1'].includes(new URL(base).hostname)&&process.env.ALLOW_TEST_MFA!=='1')throw new Error('Remote MFA test requires explicit flag.');
const label=process.env.MFA_TEST_ACCOUNT||'B';assert.ok(['A','B'].includes(label));
const fixture=JSON.parse(await readFile(new URL('../tests/support/live-storage-fixture.json',import.meta.url),'utf8')).fixtures.find(f=>f.label===label),expected=fixture.user;
const credentials={email:process.env[`SUPABASE_TEST_USER_${label}_EMAIL`],password:process.env[`SUPABASE_TEST_USER_${label}_PASSWORD`]};
async function storageSign(token){return fetch(new URL(`/storage/v1/object/sign/adminpoint-documents/${fixture.organization}/${fixture.project}/${fixture.storageKey}`,process.env.NEXT_PUBLIC_SUPABASE_URL),{method:'POST',headers:{apikey:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({expiresIn:1}),redirect:'error',signal:AbortSignal.timeout(15000)});}
if(process.env.VERIFY_STORAGE_MFA==='1')assert.equal(label,'A','Storage MFA test requires the enabled synthetic fixture A.');
function client(initial){const jar=new Map(initial);const send=async(path,body)=>{const response=await fetch(base+path,{method:body?'POST':'GET',headers:{Origin:base,Cookie:[...jar].map(([k,v])=>k+'='+v).join('; '),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,redirect:'manual',signal:AbortSignal.timeout(15000)});for(const line of response.headers.getSetCookie()){const pair=line.split(';')[0],i=pair.indexOf('=');jar.set(pair.slice(0,i),pair.slice(i+1));}return response;};send.copy=()=>client(jar);send.token=()=>[...jar].find(([name])=>name.endsWith('ap360-session'))?.[1];return send;}
function code(secret){let bits=0,value=0,bytes=[];for(const c of secret.toUpperCase().replace(/=|\s/g,'')){const n='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c);assert.ok(n>=0);value=(value<<5)|n;bits+=5;if(bits>=8){bytes.push((value>>>(bits-8))&255);bits-=8;}}
 const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const hash=createHmac('sha1',Buffer.from(bytes)).update(counter).digest(),offset=hash[hash.length-1]&15;return String((hash.readUInt32BE(offset)&0x7fffffff)%1000000).padStart(6,'0');}
const nextWindow=()=>new Promise(resolve=>setTimeout(resolve,31000-Date.now()%30000));
const provider=async(path,token,body,method='POST')=>fetch(new URL('/auth/v1/'+path,process.env.NEXT_PUBLIC_SUPABASE_URL),{method,headers:{apikey:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,authorization:'Bearer '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(15000)});
const c=client();let backup=c,factor=null,secret=null,initialToken=null,stage='login',passed=false;
try{
 const login=await c('/api/auth/login',credentials);assert.equal(login.status,200);assert.ok(!(await login.json()).mfaRequired);
 initialToken=c.token();assert.equal((await(await c('/api/workspace/profile')).json()).profile.id,expected);
 if(process.env.VERIFY_STORAGE_MFA==='1'){stage='direct Storage before MFA';assert.equal((await storageSign(initialToken)).status,200);}
 const info=await c('/api/auth/mfa');assert.equal(info.status,200);assert.equal((await info.json()).factors.filter(f=>f.status==='verified').length,0,'Refusing to alter an account with existing MFA.');
 stage='enroll';const enrollment=await c('/api/auth/mfa',{action:'enroll'});assert.equal(enrollment.status,200);const data=await enrollment.json();factor=data.id;secret=data.totp.secret;
 stage='verify enrollment';const proof=await c('/api/auth/mfa',{action:'verify',factor_id:factor,code:code(secret)});assert.equal(proof.status,200);backup=c.copy();assert.equal((await c('/api/workspace/profile')).status,200);
 console.log('TOTP enrolled and verified; AAL2 session accesses profile.');
 if(process.env.VERIFY_STORAGE_MFA==='1'){stage='direct Storage MFA guard';assert.ok([400,401,403,404].includes((await storageSign(initialToken)).status));assert.equal((await storageSign(c.token())).status,200);console.log('Direct Storage rejects AAL1 with verified MFA and permits AAL2.');}
 stage='password-only login gate';const pending=client(),attempt=await pending('/api/auth/login',credentials);assert.equal(attempt.status,200);assert.equal((await attempt.json()).mfaRequired,true);assert.equal((await pending('/api/workspace/profile')).status,401);
 const wrong=code(secret)==='000000'?'111111':'000000';assert.equal((await pending('/api/auth/mfa',{action:'verify',factor_id:factor,code:wrong})).status,400);
 console.log('Password alone and incorrect TOTP are rejected. Waiting for next TOTP window.');
 await nextWindow();stage='second-factor login';assert.equal((await pending('/api/auth/mfa',{action:'verify',factor_id:factor,code:code(secret)})).status,200);assert.equal((await pending('/api/workspace/profile')).status,200);
 assert.equal((await pending('/api/auth/mfa',{action:'remove',factor_id:factor})).status,200);factor=null;
 await pending('/api/auth/logout?format=json',{});passed=true;console.log('Full MFA login passed and the test authenticator was removed.');
}catch{console.error('MFA test failed at: '+stage);process.exitCode=1;}
finally{
 if(factor){let cleaned=false;
  try{const r=await backup('/api/auth/mfa',{action:'remove',factor_id:factor});cleaned=r.ok;}catch{}
  if(!cleaned&&secret&&initialToken){try{
   await nextWindow();const challenge=await provider('factors/'+factor+'/challenge',initialToken,{});assert.equal(challenge.status,200);const id=(await challenge.json()).id;
   const response=await provider('factors/'+factor+'/verify',initialToken,{challenge_id:id,code:code(secret)});assert.equal(response.status,200);const session=await response.json();
   const user=await provider('user',session.access_token,null,'GET');assert.equal((await user.json()).id,expected);
   cleaned=(await provider('factors/'+factor,session.access_token,null,'DELETE')).ok;
  }catch{}}
  if(!cleaned){console.error('Remove the synthetic account '+label+' test factor manually; id: '+factor);process.exitCode=1;}else console.log('Test authenticator cleanup confirmed.');
 }
 try{await backup('/api/auth/logout?format=json',{});}catch{}
 if(!passed)process.exitCode=1;
}
