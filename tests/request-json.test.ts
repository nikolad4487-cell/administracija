import {test} from 'node:test';
import assert from 'node:assert/strict';
import {boundedJson} from '../src/lib/server/request-json';
test('bounded JSON rejects oversized/malformed content and wrong types',async()=>{
 const req=(body:string,type='application/json')=>new Request('https://example.test',{method:'POST',headers:{'Content-Type':type},body});
 assert.deepEqual(await boundedJson(req('{"name":"Ime"}')),{name:'Ime'});
 await assert.rejects(boundedJson(req('x'.repeat(5000))),{status:413});
 await assert.rejects(boundedJson(req('{bad')),{status:400});
 await assert.rejects(boundedJson(req('{}','text/plain')),{status:415});
});
