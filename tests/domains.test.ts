import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeHostname,hasVerification } from '../src/lib/server/domains';
test('canonical domain normalization and unsafe inputs',()=>{
 assert.equal(normalizeHostname('Admin.Example.COM.'),'admin.example.com');
 assert.equal(normalizeHostname('račun.example.com'),'xn--raun-hua.example.com');
 for(const host of ['https://example.com','user@example.com','example.com/path','example.com:443','evil.com\\good.com','*.example.com','a..example.com','localhost']) assert.throws(()=>normalizeHostname(host));
});
test('DNS ownership requires exact TXT token, including split chunks',()=>{
 assert.equal(hasVerification([['adminpoint-verification=','abc']],'abc'),true);
 assert.equal(hasVerification([['prefix-adminpoint-verification=abc']],'abc'),false);
 assert.equal(hasVerification([['adminpoint-verification=wrong']],'abc'),false);
});
