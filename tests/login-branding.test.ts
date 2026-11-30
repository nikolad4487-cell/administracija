import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loginBranding,defaultLoginBranding} from '../src/lib/server/login-branding';
test('public branding whitelists text and safe hex color only',()=>{
 const result=loginBranding({title:' Moj ured ',subtitle:'Dobro došli',accent:'#123ABC',secret:'do-not-render',logo:'javascript:alert(1)'},'Projekt');
 assert.deepEqual(result,{title:'Moj ured',subtitle:'Dobro došli',accent:'#123ABC'});
 assert.equal(loginBranding({accent:'red; background:url(https://attacker.example)'},'Projekt').accent,defaultLoginBranding.accent);
 assert.equal(loginBranding(null,'Projekt').title,'Projekt');
});
