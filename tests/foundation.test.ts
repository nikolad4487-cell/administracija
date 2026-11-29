import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readiness } from '../src/lib/server/health';
import { readConfig } from '../src/lib/server/config';
test('missing database is not ready',async()=>assert.equal((await readiness()).status,'not_configured'));
test('successful probe is ready',async()=>assert.equal((await readiness(async()=>{})).status,'ready'));
test('failed probe hides credentials',async()=>{const r=await readiness(async()=>{throw new Error('secret-password')});assert.equal(r.status,'unavailable');assert.ok(!JSON.stringify(r).includes('secret-password'));});
test('invalid environment and database URL are rejected',()=>{assert.throws(()=>readConfig({APP_ENV:'unknown'}));assert.throws(()=>readConfig({DATABASE_URL:'invalid'}));});
