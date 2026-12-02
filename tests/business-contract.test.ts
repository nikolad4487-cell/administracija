import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {resources,resourceByCode,nativeModuleCodes} from '../src/lib/business/catalog';
import {parseRecord,euroCents} from '../src/lib/business/validation';
import {sealConnection,openConnection} from '../src/lib/server/integrations/connection-crypto';
import {sourceModule} from '../src/lib/business/source-policy';
test('native contracts have unique resources, valid project-scoped relations and all requested module groups',()=>{
 assert.equal(new Set(resources.map(r=>r.code)).size,resources.length);
 for(const resource of resources)for(const field of resource.fields)if(field.reference)assert.ok(resourceByCode(field.reference),resource.code+': '+field.reference);
 for(const code of ['clients','contracts','finance','accounting','catalog','orders','inventory','manufacturing','hr','tasks','support','knowledge','automation','analytics','custom_fields'])assert.ok(nativeModuleCodes.includes(code));
});
test('business money is exact in cents; arbitrary fields, negative values and invalid dates are rejected',()=>{
 assert.equal(euroCents('12,34'),1234);assert.equal(euroCents('0.01'),1);for(const v of ['12,345','-1','1e3','1.2.3','Infinity'])assert.throws(()=>euroCents(v));
 const r=resourceByCode('transactions')!;assert.throws(()=>parseRecord(r,{name:'Valid',direction:'prihod',amount_cents:-1,status:'realizirano'}));
 assert.throws(()=>parseRecord(r,{name:'Valid',direction:'prihod',amount_cents:100,status:'realizirano',organization_id:'forged'}));
 assert.throws(()=>parseRecord(resourceByCode('events')!,{name:'Invalid interval',starts_at:'2026-12-03T12:00:00Z',ends_at:'2026-12-02T12:00:00Z'}));
});
test('journal lines must have a positive amount on exactly one side',()=>{
 const id='58f32a0b-f52a-4b36-8602-6b040632b29a',spec=resourceByCode('journal_lines')!;
 assert.throws(()=>parseRecord(spec,{journal_id:id,account_id:id,debit_cents:100,credit_cents:100}));
 assert.throws(()=>parseRecord(spec,{journal_id:id,account_id:id,debit_cents:0,credit_cents:0}));
 assert.equal(parseRecord(spec,{journal_id:id,account_id:id,debit_cents:1234,credit_cents:0}).debit_cents,1234);
});
test('project connection ciphertext is authenticated and bound to its exact tenant/project context',()=>{
 const key=randomBytes(32).toString('base64'),secret={access:'SYNTHETIC_ACCESS',refresh:'SYNTHETIC_REFRESH'},a=sealConnection(secret,'organization-A/project-A',key),b=sealConnection(secret,'organization-A/project-A',key);
 assert.notEqual(a,b);assert.equal(a.includes('SYNTHETIC'),false);assert.deepEqual(openConnection(a,'organization-A/project-A',key),secret);
 assert.throws(()=>openConnection(a,'organization-B/project-B',key));assert.throws(()=>openConnection(a,'organization-A/project-A',randomBytes(32).toString('base64')));
 const parts=a.split('.');parts[3]=(parts[3][0]==='A'?'B':'A')+parts[3].slice(1);assert.throws(()=>openConnection(parts.join('.'),'organization-A/project-A',key));
 assert.throws(()=>sealConnection(secret,'context','invalid'));
});
test('source operations retain their owning module gate instead of bypassing disabled modules',()=>{
 assert.equal(sourceModule('/rest/v1/rpc/confirm_bank_payment'),'payments');assert.equal(sourceModule('/rest/v1/services?select=*'),'catalog');
 assert.equal(sourceModule('/functions/v1/admin-tools',{action:'invite'}),'access');assert.equal(sourceModule('/functions/v1/admin-tools',{action:'portfolio-upload'}),'content');
 assert.equal(sourceModule('/auth/v1/token'),null);assert.equal(sourceModule('/rest/v1/unknown'),null);
});

test('calendar compares actual instants across offsets and rejects reverse ranges',()=>{
 const calendar=resourceByCode('events')!;
 assert.doesNotThrow(()=>parseRecord(calendar,{name:'Offset boundary',starts_at:'2026-12-02T11:00:00+02:00',ends_at:'2026-12-02T10:30:00+01:00'}));
 assert.throws(()=>parseRecord(calendar,{name:'Reverse boundary',starts_at:'2026-12-02T10:00:00+01:00',ends_at:'2026-12-02T10:30:00+02:00'}));
});

test('read-only order totals and package flags cannot be supplied as editable fields',()=>{
 assert.throws(()=>parseRecord(resourceByCode('orders')!,{name:'Forged paid balance',client_id:'58f32a0b-f52a-4b36-8602-6b040632b29a',status:'received',paid_cents:5000}));
 assert.throws(()=>parseRecord(resourceByCode('services')!,{name:'Forged package flag',slug:'test',category:'Test',packages_enabled:true}));
});
