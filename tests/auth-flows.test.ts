import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pkcePair,recoveryToken} from '../src/lib/server/recovery-policy';
import {factorsFor,mfaAction,assuranceLevel,enrollmentSchema} from '../src/lib/server/mfa-policy';
const jwt=(data:object)=>'header.'+Buffer.from(JSON.stringify(data)).toString('base64url')+'.signature';
test('PKCE verifiers are independent and challenge is exact SHA256',()=>{const a=pkcePair(),b=pkcePair();assert.notEqual(a.verifier,b.verifier);assert.match(a.verifier,/^[A-Za-z0-9_-]{43}$/);assert.equal(a.challenge,createHash('sha256').update(a.verifier).digest('base64url'));});
test('recovery scope cannot be inferred from normal password or refresh JWT',()=>{assert.equal(recoveryToken(jwt({amr:[{method:'password'}]})),false);assert.equal(recoveryToken(jwt({amr:[{method:'recovery'},{method:'totp'}]})),true);assert.equal(recoveryToken('invalid'),false);});
test('MFA factor schema supports nullable names and excludes other factor kinds',()=>{const id='58f32a0b-f52a-4b36-8602-6b040632b29a';assert.equal(factorsFor({factors:[{id,factor_type:'totp',status:'verified',friendly_name:null},{id,factor_type:'phone',status:'verified'}]}).length,1);assert.equal(mfaAction.safeParse({action:'verify',factor_id:id,code:'123456'}).success,true);assert.equal(mfaAction.safeParse({action:'verify',factor_id:id,code:'12345<script>'}).success,false);assert.equal(mfaAction.safeParse({action:'remove',factor_id:'../../users'}).success,false);assert.equal(assuranceLevel(jwt({aal:'aal1'})),'aal1');});

test('provider XML QR payload above 400 KB is accepted but remains bounded',()=>{const id='58f32a0b-f52a-4b36-8602-6b040632b29a';assert.equal(enrollmentSchema.safeParse({id,totp:{qr_code:'<?xml?><svg>'+ ' '.repeat(452088)+'</svg>',secret:'SYNTHETIC'}}).success,true);assert.equal(enrollmentSchema.safeParse({id,totp:{qr_code:'x'.repeat(1024*1024+1),secret:'SYNTHETIC'}}).success,false);});
