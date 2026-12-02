import assert from 'node:assert/strict';
const base=process.env.SMOKE_URL || 'http://127.0.0.1:3000';
const home=await fetch(base); assert.equal(home.status,200); const html=await home.text(); assert.ok(html.includes('AdmiNova')); assert.ok(html.includes('lang="hr"')); assert.equal(home.headers.get('x-frame-options'),'DENY');
const health=await fetch(base+'/api/v1/health'); const data=await health.json();
assert.equal(health.status,process.env.EXPECT_DATABASE==='ready'?200:503);assert.equal(data.status,process.env.EXPECT_DATABASE==='ready'?'ready':'not_configured');assert.ok(data.requestId);assert.equal(health.headers.get('cache-control'),'no-store');
console.log('HTTP provjere početne stranice, sigurnosnih zaglavlja i spremnosti: prošle.');

for (const headers of [{}, {'x-user-id':'00000000-0000-4000-8000-000000000001','x-project-id':'00000000-0000-4000-8000-000000000002'}, {authorization:'Bearer forged-token'}]) {
 const response=await fetch(base+'/api/v1/projects',{headers}); assert.equal(response.status,401); assert.equal(response.headers.get('cache-control'),'no-store');
}
console.log('Neautenticirani i krivotvoreni zahtjevi za projekte: odbijeni.');

for (const path of ['/api/v1/projects/00000000-0000-4000-8000-000000000001/documents','/api/v1/projects/00000000-0000-4000-8000-000000000001/documents/00000000-0000-4000-8000-000000000002/download']) {
 const response=await fetch(base+path,{method:'POST',headers:{origin:base,'x-user-id':'forged','x-file-name':'test.txt','content-type':'text/plain'},body:'test'});assert.equal(response.status,401);assert.equal(response.headers.get('cache-control'),'no-store');
 const crossOrigin=await fetch(base+path,{method:'POST',headers:{origin:'https://foreign.example','content-type':'text/plain'},body:'test'});assert.equal(crossOrigin.status,403);
}
console.log('Neautenticirani upload i potpisivanje preuzimanja: odbijeni.');

const login=await fetch(base+'/login');assert.equal(login.status,200);assert.ok((await login.text()).includes('Prijavite se'));
const protectedPage=await fetch(base+'/workspace',{redirect:'manual'});assert.equal(protectedPage.status,307);assert.ok(protectedPage.headers.get('location')?.endsWith('/login'));
const csrf=await fetch(base+'/api/auth/login',{method:'POST',headers:{origin:'https://foreign.example','Content-Type':'application/json'},body:'{}'});assert.equal(csrf.status,403);
const malformed=await fetch(base+'/api/auth/login',{method:'POST',headers:{origin:base,'Content-Type':'application/json'},body:'{}'});assert.equal(malformed.status,400);
const oversized=await fetch(base+'/api/auth/login',{method:'POST',headers:{origin:base,'Content-Type':'application/json'},body:'x'.repeat(5000)});assert.equal(oversized.status,413);
const logout=await fetch(base+'/api/auth/logout',{method:'POST',headers:{origin:base},redirect:'manual'});assert.equal(logout.status,303);assert.ok(logout.headers.get('set-cookie')?.includes('HttpOnly'));assert.ok(logout.headers.get('set-cookie')?.includes('SameSite=lax'));
console.log('Prijavna stranica, zaštita radnog prostora, CSRF, validacija i odjava: prošli.');
