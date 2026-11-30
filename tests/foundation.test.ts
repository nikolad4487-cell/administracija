import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readiness } from '../src/lib/server/health';
import { readConfig } from '../src/lib/server/config';
test('missing database is not ready',async()=>assert.equal((await readiness()).status,'not_configured'));
test('successful probe is ready',async()=>assert.equal((await readiness(async()=>{})).status,'ready'));
test('failed probe hides credentials',async()=>{const r=await readiness(async()=>{throw new Error('secret-password')});assert.equal(r.status,'unavailable');assert.ok(!JSON.stringify(r).includes('secret-password'));});
test('invalid environment and database URL are rejected',()=>{assert.throws(()=>readConfig({APP_ENV:'unknown'}));assert.throws(()=>readConfig({DATABASE_URL:'invalid'}));});

test('database diagnostic returns only fixed safe categories, never error text',async()=>{
 for(const [code,expected] of [['28P01','authentication_failed'],['SELF_SIGNED_CERT_IN_CHAIN','tls_ca_untrusted'],['CERT_HAS_EXPIRED','tls_certificate_expired'],['ERR_TLS_CERT_ALTNAME_INVALID','tls_hostname_mismatch'],['EAI_AGAIN','connection_failed'],['42501','permission_denied'],['RUNTIME_ROLE_DENIED','runtime_role_denied'],['42P01','schema_missing'],['secret-password','database_unavailable']]){
  const state=await readiness(async()=>{throw Object.assign(new Error('postgres://secret-password@host'),{code});});
  assert.equal('reason' in state?state.reason:null,expected);assert.ok(!JSON.stringify(state).includes('secret-password'));
 }
});
