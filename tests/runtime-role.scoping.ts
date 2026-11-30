import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import postgres from 'postgres';
const url=process.env.TEST_DATABASE_URL;
if(!url||!['localhost','127.0.0.1'].includes(new URL(url).hostname)||!new URL(url).pathname.endsWith('_test'))throw new Error('Potreban je lokalni *_test PostgreSQL.');
const sql=postgres(url,{max:1,onnotice:()=>{}});
test('PG16+ explicit SET role repair without inheritance or RLS bypass',async()=>{
 try{await sql.begin(async tx=>{
  const name='adminova_runtime_'+randomUUID().replaceAll('-','');
  await tx.unsafe(`create role "${name}" nologin nosuperuser nobypassrls`);
  await tx.unsafe(`grant adminpoint_user to "${name}" with admin true, set false, inherit false`);
  await tx.unsafe(`set local session authorization "${name}"`);
  await assert.rejects(tx.savepoint(async sp=>{await sp`set local role adminpoint_user`;}),{code:'42501'});
  const repair=(await readFile('docs/sql/repair-runtime-role.sql','utf8')).replace(/^begin;$/m,'').replace(/^commit;$/m,'');
  await tx.unsafe(repair);await tx.unsafe(repair);
  await tx`set local role adminpoint_user`;
  const [role]=await tx`select current_user as role,rolsuper,rolbypassrls from pg_roles where rolname=current_user`;
  assert.equal(role.role,'adminpoint_user');assert.equal(role.rolsuper,false);assert.equal(role.rolbypassrls,false);
  await tx`reset session authorization`;
  throw new Error('rollback_role_repair');
 }).catch(e=>{if(e.message!=='rollback_role_repair')throw e;});}
 finally{await sql.end();}
});
