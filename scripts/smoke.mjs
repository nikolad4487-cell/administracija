import assert from 'node:assert/strict';
const base=process.env.SMOKE_URL || 'http://127.0.0.1:3000';
const home=await fetch(base); assert.equal(home.status,200); const html=await home.text(); assert.ok(html.includes('AdminPoint')); assert.ok(html.includes('lang="hr"')); assert.equal(home.headers.get('x-frame-options'),'DENY');
const health=await fetch(base+'/api/v1/health'); const data=await health.json();
assert.equal(health.status,process.env.EXPECT_DATABASE==='ready'?200:503);assert.equal(data.status,process.env.EXPECT_DATABASE==='ready'?'ready':'not_configured');assert.ok(data.requestId);assert.equal(health.headers.get('cache-control'),'no-store');
console.log('HTTP provjere početne stranice, sigurnosnih zaglavlja i spremnosti: prošle.');
