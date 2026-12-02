import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bridgeOperation,chunkable,sanitizeBridgeUser} from '../src/lib/server/integrations/formapoint-bridge-policy';
import operations from '../src/lib/server/integrations/formapoint-operations.json';
test('native FormaPoint table/RPC/function operations stay on fixed authenticated sources',()=>{
 for(const table of operations.tables)assert.equal(bridgeOperation('supabase','/rest/v1/'+table,'GET').url.origin,'https://heseilggogbtmqeuwlku.supabase.co');
 for(const fn of operations.rpcs)assert.equal(bridgeOperation('supabase','/rest/v1/rpc/'+fn,'POST').mutating,true);
 for(const fn of operations.functions)assert.equal(bridgeOperation('supabase','/functions/v1/'+fn,'POST').mutating,true);
 for(const api of operations.siteApis)assert.equal(bridgeOperation('site','/api/'+api,'POST').url.origin,'https://admin.formapoint.online');
});
test('arbitrary proxy hosts, traversal, service-role functions and Auth token endpoints are denied',()=>{
 for(const [target,path,method] of [['supabase','//evil.invalid/x','GET'],['supabase','/rest/v1/../auth/v1/user','GET'],['supabase','/rest/v1/%2e%2e/auth/v1/user','GET'],['supabase','/auth/v1/token','POST'],['supabase','/auth/v1/admin/users','GET'],['supabase','/rest/v1/rpc/apply_payment_event','POST'],['supabase','/rest/v1/unknown_table','GET'],['site','/api/unknown','POST'],['evil','/rest/v1/orders','GET'],['supabase','/functions/v1/stripe-webhook','POST']])assert.throws(()=>bridgeOperation(target,path,method));
 assert.throws(()=>bridgeOperation('supabase','/rest/v1/orders?limit=999999','GET'));
 assert.equal(bridgeOperation('supabase','/rest/v1/orders?select=id%2Ctitle&limit=200','GET').method,'GET');
 assert.throws(()=>bridgeOperation('supabase','/storage/v1/object/order-files/private/file.pdf','GET'));
 assert.throws(()=>bridgeOperation('supabase','/storage/v1/object/portfolio-files/private/file.pdf','GET'));
});
test('chunk transport permits original file uploads, not login/JSON business operations',()=>{
 assert.equal(chunkable('supabase','/functions/v1/upload','POST'),true);assert.equal(chunkable('supabase','/functions/v1/admin-tools','POST'),true);assert.equal(chunkable('supabase','/storage/v1/object/payment-barcodes/aircash/file.png','POST'),true);
 assert.equal(chunkable('supabase','/rest/v1/orders','POST'),false);assert.equal(chunkable('supabase','/auth/v1/user','PUT'),false);
 assert.throws(()=>chunkable('site','/api/unknown','POST'));
});

test('native UI bootstrap contains user metadata but no provider credentials',()=>{
 const clean=sanitizeBridgeUser({id:'58f32a0b-f52a-4b36-8602-6b040632b29a',email:'synthetic@example.invalid',created_at:'2026-01-01',access_token:'SECRET_ACCESS',refresh_token:'SECRET_REFRESH',identities:[{token:'SECRET'}],user_metadata:{password:'SECRET'}});
 assert.equal(JSON.stringify(clean).includes('SECRET'),false);assert.equal(clean.email,'synthetic@example.invalid');
});
