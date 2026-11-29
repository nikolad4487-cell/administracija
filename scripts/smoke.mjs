import assert from 'node:assert/strict';
const base=process.env.SMOKE_URL || 'http://127.0.0.1:3000';
const home=await fetch(base); assert.equal(home.status,200); const html=await home.text(); assert.ok(html.includes('AdminPoint')); assert.ok(html.includes('lang="hr"')); assert.equal(home.headers.get('x-frame-options'),'DENY');
const health=await fetch(base+'/api/v1/health'); const data=await health.json();
assert.equal(health.status,process.env.EXPECT_DATABASE==='ready'?200:503);assert.equal(data.status,process.env.EXPECT_DATABASE==='ready'?'ready':'not_configured');assert.ok(data.requestId);assert.equal(health.headers.get('cache-control'),'no-store');
console.log('HTTP provjere početne stranice, sigurnosnih zaglavlja i spremnosti: prošle.');

for (const headers of [{}, {'x-user-id':'00000000-0000-4000-8000-000000000001','x-project-id':'00000000-0000-4000-8000-000000000002'}, {authorization:'Bearer forged-token'}]) {
 const response=await fetch(base+'/api/v1/projects',{headers}); assert.equal(response.status,401); assert.equal(response.headers.get('cache-control'),'no-store');
}
console.log('Neautenticirani i krivotvoreni zahtjevi za projekte: odbijeni.');

for (const path of ['/api/v1/projects/00000000-0000-4000-8000-000000000001/documents','/api/v1/projects/00000000-0000-4000-8000-000000000001/documents/00000000-0000-4000-8000-000000000002/download']) {
 const response=await fetch(base+path,{method:'POST',headers:{'x-user-id':'forged','x-file-name':'test.txt','content-type':'text/plain'},body:'test'});assert.equal(response.status,401);assert.equal(response.headers.get('cache-control'),'no-store');
}
console.log('Neautenticirani upload i potpisivanje preuzimanja: odbijeni.');
