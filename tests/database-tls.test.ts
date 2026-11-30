import postgres from 'postgres';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {databaseTls} from '../src/lib/server/database-tls.mjs';
test('remote DB always verifies TLS, including attempted URI disable and loopback lookalike',()=>{
 for(const host of ['db.example.com','localhost.attacker.example','aws-1-eu-west-1.pooler.supabase.com'])assert.deepEqual(databaseTls(`postgres://test:test@${host}/test?sslmode=disable`),{rejectUnauthorized:true});
});
test('only actual loopback development database may omit TLS',()=>{
 for(const host of ['localhost','127.0.0.1','[::1]'])assert.equal(databaseTls(`postgres://test:test@${host}/test`),false);
});

test('postgres driver preserves explicit verification despite sslmode=disable',async()=>{
 const url='postgres://test:test@db.example.com/test?sslmode=disable';
 const sql=postgres(url,{ssl:databaseTls(url)});
 try{assert.deepEqual(sql.options.ssl,{rejectUnauthorized:true});}finally{await sql.end();}
});

test('provider CA is parsed while certificate verification remains enabled',async()=>{
 const {rootCertificates}=await import('node:tls');
 const pem=rootCertificates[0];
 const config=databaseTls('postgres://test:test@db.example.com/test',pem.replaceAll('\n','\\n'));
 assert.equal(config&&config.rejectUnauthorized,true);assert.equal(config&&'ca' in config?config.ca:null,pem.trim());
 assert.throws(()=>databaseTls('postgres://test:test@db.example.com/test','not-a-certificate'));
});
