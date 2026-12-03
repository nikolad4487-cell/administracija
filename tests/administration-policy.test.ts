import {test} from 'node:test';
import assert from 'node:assert/strict';
import {administrationIdentityAllowed} from '../src/lib/server/administration-policy';
test('mailbox cannot authenticate for administration; allowed email never assigns privileges',()=>{
 for(const email of ['info@formapoint.online',' INFO@FORMAPOINT.ONLINE '])assert.equal(administrationIdentityAllowed(email),false);
 for(const email of ['admin@adminova.online','admin@formapoint.online','user@example.test',undefined])assert.equal(administrationIdentityAllowed(email),true);
});
