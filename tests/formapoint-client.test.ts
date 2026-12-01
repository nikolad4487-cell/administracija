import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FormapointClient,FpError} from '../src/lib/server/integrations/formapoint-client';
import {fpQuery} from '../src/lib/server/integrations/formapoint-policy';
const user='58f32a0b-f52a-4b36-8602-6b040632b29a';
const response=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
test('FormaPoint login uses only pinned HTTPS Auth and verifies actual ADMIN role',async()=>{
 const paths:string[]=[];
 const client=new FormapointClient(async(input,init)=>{const u=new URL(String(input));assert.equal(u.origin,'https://heseilggogbtmqeuwlku.supabase.co');assert.equal(init?.redirect,'error');paths.push(u.pathname);if(u.pathname==='/auth/v1/token'){assert.equal(init?.method,'POST');assert.equal(JSON.parse(String(init?.body)).password,'synthetic-only');return response({access_token:'synthetic-token',expires_in:3600});}if(u.pathname==='/auth/v1/user')return response({id:user});assert.equal(u.pathname,'/rest/v1/user_roles');assert.equal(u.searchParams.get('user_id'),'eq.'+user);return response([{role:'ADMIN'}]);});
 const result=await client.connect('fixture@example.invalid','synthetic-only');assert.equal(result.userId,user);assert.equal(result.seconds,3600);assert.deepEqual(paths,['/auth/v1/token','/auth/v1/user','/rest/v1/user_roles']);
});
test('customer and MFA AAL1 cannot connect; failed newly-created source session is logged out',async()=>{
 for(const mfa of [false,true]){let loggedOut=false;const client=new FormapointClient(async(input,init)=>{const u=new URL(String(input));if(u.pathname.endsWith('/logout')){loggedOut=true;return new Response(null,{status:204});}if(u.pathname.endsWith('/token'))return response({access_token:'header.'+Buffer.from(JSON.stringify({aal:'aal1'})).toString('base64url')+'.signature',expires_in:3600});if(u.pathname.endsWith('/user'))return response({id:user,factors:mfa?[{status:'verified'}]:[]});return response([]);});await assert.rejects(client.connect('fixture@example.invalid','synthetic'),(e:unknown)=>e instanceof FpError&&e.status===403);assert.equal(loggedOut,true);}
});
test('FormaPoint reads fixed projections, strips unexpected upstream fields and never writes business data',async()=>{
 const client=new FormapointClient(async(input,init)=>{const u=new URL(String(input));assert.equal(init?.method,'GET');assert.equal(u.pathname,'/rest/v1/orders');assert.ok(!u.search.includes('*'));assert.equal(u.searchParams.get('limit'),'26');assert.equal(u.searchParams.get('offset'),'25');return response(Array.from({length:26},()=>({id:user,number:'SYNTHETIC',unexpected_secret:'must be stripped'})));});
 const result=await client.read('synthetic','orders',25);assert.equal(result.rows.length,25);assert.equal(result.nextOffset,50);assert.equal('unexpected_secret' in result.rows[0],false);
});
test('arbitrary source tables, RPC and invalid pagination rejected',()=>{for(const resource of ['../auth/users','business_settings','site_settings','rpc/admin_users','services?select=*'])assert.equal(fpQuery.safeParse({resource,offset:0}).success,false);for(const offset of [-1,1.5,10001,'invalid'])assert.equal(fpQuery.safeParse({resource:'services',offset}).success,false);});
test('source error details and oversized replies are not forwarded',async()=>{
 const denied=new FormapointClient(async()=>response({error:'sensitive-provider-detail'},403));await assert.rejects(denied.administrator('synthetic'),(e:unknown)=>e instanceof FpError&&e.status===403&&!e.message.includes('sensitive'));
 const large=new FormapointClient(async()=>new Response('x'.repeat(1024*1024+1)));await assert.rejects(large.administrator('synthetic'),(e:unknown)=>e instanceof FpError&&e.status===503);
});
