import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sameOrigin} from '../src/lib/server/login-security';
test('login and logout reject cross-origin and missing origins',()=>{
 assert.equal(sameOrigin(new Request('https://admin.example/api/auth/login',{headers:{origin:'https://admin.example'}})),true);
 for(const origin of ['https://evil.example','null','https://admin.example.evil.test'])assert.equal(sameOrigin(new Request('https://admin.example/api/auth/login',{headers:{origin}})),false);
 assert.equal(sameOrigin(new Request('https://admin.example/api/auth/login')),false);
});

test('same-origin checks use HTTP authority behind a deployment adapter',()=>{
 assert.equal(sameOrigin(new Request('https://localhost/api/auth/login',{headers:{host:'admin.example',origin:'https://admin.example'}})),true);
 assert.equal(sameOrigin(new Request('https://localhost/api/auth/login',{headers:{host:'admin.example',origin:'https://evil.example','x-forwarded-host':'evil.example'}})),false);
});
