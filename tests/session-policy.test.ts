import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tokenIssuedAt,tokenSessionId,sessionAllowed} from '../src/lib/server/session-policy';
const token=(claims:object)=>'header.'+Buffer.from(JSON.stringify(claims)).toString('base64url')+'.signature';
test('app cutoff rejects older verified JWT issue times and malformed claims',()=>{
 const t=token({iat:1700000000,session_id:'58f32a0b-f52a-4b36-8602-6b040632b29a'});
 assert.equal(sessionAllowed(t,new Date(1700000000000)),true);assert.equal(sessionAllowed(t,new Date(1700000000001)),false);
 assert.equal(tokenIssuedAt('invalid'),null);assert.equal(tokenIssuedAt(token({iat:'1700000000'})),null);assert.equal(sessionAllowed(t,'invalid'),false);
 assert.equal(tokenSessionId(t),'58f32a0b-f52a-4b36-8602-6b040632b29a');assert.equal(tokenSessionId(token({session_id:'invalid'})),null);
});

test('verified MFA factors cannot be bypassed with aal1 tokens',async()=>{
 const {mfaSatisfied}=await import('../src/lib/server/session-policy');
 const user={factors:[{status:'verified',factor_type:'totp'}]};
 assert.equal(mfaSatisfied(user,token({aal:'aal1'})),false);assert.equal(mfaSatisfied(user,token({aal:'aal2'})),true);
 assert.equal(mfaSatisfied({},token({aal:'aal1'})),true);assert.equal(mfaSatisfied({factors:'invalid'},token({aal:'aal2'})),false);
});
