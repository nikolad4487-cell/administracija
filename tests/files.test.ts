import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateFile,readBoundedBody,MAX_FILE_SIZE} from '../src/lib/server/files';
const bytes=(s:string)=>new TextEncoder().encode(s);
test('valid UTF-8 text and signature of PDF accepted',()=>{
 assert.equal(validateFile('račun.txt','text/plain; charset=utf-8',bytes('Pozdrav')),'text/plain');
 assert.equal(validateFile('izvod.pdf','application/pdf',bytes('%PDF-1.7')),'application/pdf');
});
test('path traversal, active types, fake content and extension mismatches rejected',()=>{
 for(const name of ['../x.txt','x\\x.txt','x\u0000.txt',''])assert.throws(()=>validateFile(name,'text/plain',bytes('a')));
 assert.throws(()=>validateFile('x.png','image/png',bytes('<script>')));
 assert.throws(()=>validateFile('x.html','text/html',bytes('<script>')));
 assert.throws(()=>validateFile('x.pdf','text/plain',bytes('a')));
 assert.throws(()=>validateFile('x.txt','text/plain',new Uint8Array([0,1,255])));
});
test('empty and oversized files rejected',()=>{
 assert.throws(()=>validateFile('x.txt','text/plain',new Uint8Array()));
 assert.throws(()=>validateFile('x.txt','text/plain',new Uint8Array(MAX_FILE_SIZE+1)));
});
test('bounded stream rejects excess data without trusting Content-Length',async()=>{
 const body=new ReadableStream({start(c){c.enqueue(new Uint8Array(MAX_FILE_SIZE));c.enqueue(new Uint8Array(1));c.close();}});
 const request=new Request('https://example.com',{method:'POST',body,duplex:'half'} as RequestInit);
 await assert.rejects(readBoundedBody(request));
 assert.equal(new TextDecoder().decode(await readBoundedBody(new Request('https://example.com',{method:'POST',body:'abc'}))),'abc');
});
