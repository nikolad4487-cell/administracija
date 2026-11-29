import { test } from 'node:test';
import assert from 'node:assert/strict';
import postgres from 'postgres';
import { randomUUID } from 'node:crypto';
const url=process.env.TEST_DATABASE_URL;
if(!url || !new URL(url).pathname.endsWith('_test')) throw new Error('TEST_DATABASE_URL mora upućivati na zasebnu bazu s nastavkom _test.');
const sql=postgres(url,{max:1,onnotice:()=>{}});
test('RLS izolacija na stvarnom PostgreSQL-u',async t=>{
 try {
 await sql.begin(async tx=>{
 const user=randomUUID(), other=randomUUID(), a=randomUUID(), b=randomUUID(), p=randomUUID(), q=randomUUID(), sibling=randomUUID(), role=randomUUID(), roleB=randomUUID();
 await tx`insert into adminpoint.profiles(id,display_name) values(${user},'Sintetički A'),(${other},'Sintetički B')`;
 await tx`insert into adminpoint.organizations(id,name) values(${a},'Test A'),(${b},'Test B')`;
 await tx`insert into adminpoint.projects(id,organization_id,name) values(${p},${a},'Projekt A'),(${q},${b},'Projekt B'),(${sibling},${a},'Drugi projekt A')`;
 await tx`insert into adminpoint.roles(id,organization_id,project_id,name) values(${role},${a},${p},'Voditelj'),(${roleB},${b},${q},'Voditelj')`;
 for(const permission of ['project.read','settings.read','settings.write','documents.read','documents.write']){
 await tx`insert into adminpoint.role_permissions values(${a},${p},${role},${permission}),(${b},${q},${roleB},${permission})`;
 }
 await tx`insert into adminpoint.memberships values(${a},${p},${user},${role},true),(${b},${q},${other},${roleB},true)`;
 await tx`insert into adminpoint.modules(code,name) values('documents','Dokumentacija') on conflict do nothing`;
 await tx`insert into adminpoint.enabled_modules values(${a},${p},'documents',true),(${b},${q},'documents',false)`;
 const settingA=randomUUID(), settingB=randomUUID();
 await tx`insert into adminpoint.settings(id,organization_id,project_id,key,value) values(${settingA},${a},${p},'test','{}'),(${settingB},${b},${q},'test','{}')`;
 await tx`insert into adminpoint.documents(organization_id,project_id,filename,mime_type,size_bytes) values(${a},${p},'A.txt','text/plain',10),(${b},${q},'B.txt','text/plain',10)`;
 const asUser=async(id:string)=>{await tx`reset role`;await tx`select set_config('adminpoint.user_id',${id},true)`;await tx`set local role adminpoint_user`;};
 await asUser(user);
 await t.test('runtime role nema bypassrls ni superuser',async()=>{const [r]=await tx`select rolsuper,rolbypassrls from pg_roles where rolname=current_user`;assert.equal(r.rolsuper,false);assert.equal(r.rolbypassrls,false);});
 await t.test('vidljiva samo vlastita organizacija i dodijeljeni projekt',async()=>{assert.deepEqual((await tx`select id from adminpoint.projects`).map(r=>r.id),[p]);assert.deepEqual((await tx`select id from adminpoint.organizations`).map(r=>r.id),[a]);});
 await t.test('tuđi ID ne omogućuje čitanje ni izmjenu',async()=>{assert.equal((await tx`select * from adminpoint.settings where id=${settingB}`).length,0);assert.equal((await tx`update adminpoint.settings set value='{"attacked":true}' where id=${settingB} returning id`).length,0);});
 await t.test('dopušteni upis vlastitih postavki radi',async()=>{assert.equal((await tx`update adminpoint.settings set value='{"ok":true}' where id=${settingA} returning id`).length,1);});
 await t.test('krivotvoreni tenant insert odbijen RLS-om',async()=>{await assert.rejects(tx.savepoint(async sp=>{await sp`insert into adminpoint.settings(organization_id,project_id,key) values(${b},${q},'attack')`;}),{code:'42501'});});
 await t.test('premještanje zapisa u tuđi tenant odbijeno',async()=>{await assert.rejects(tx.savepoint(async sp=>{await sp`update adminpoint.settings set organization_id=${b},project_id=${q} where id=${settingA}`;}),{code:'42501'});});
 await t.test('nema samostalne eskalacije uloga',async()=>{await assert.rejects(tx.savepoint(async sp=>{await sp`update adminpoint.memberships set role_id=${roleB} where user_id=${user}`;}),{code:'42501'});});
 await t.test('audit se ne može proizvoljno unositi',async()=>{await assert.rejects(tx.savepoint(async sp=>{await sp`insert into adminpoint.audit_logs(organization_id,project_id,action) values(${a},${p},'forged')`;}),{code:'42501'});});
 await t.test('dokumenti poštuju izolaciju i aktivaciju modula',async()=>{assert.equal((await tx`select * from adminpoint.documents`).length,1);await asUser(other);assert.equal((await tx`select * from adminpoint.documents`).length,0);await asUser(user);});
 await t.test('anonimni identitet nema poslovnih podataka',async()=>{await asUser('');assert.equal((await tx`select * from adminpoint.projects`).length,0);await asUser(user);});
 await t.test('blokirani korisnik odmah gubi pristup',async()=>{await tx`reset role`;await tx`update adminpoint.profiles set blocked=true where id=${user}`;await asUser(user);assert.equal((await tx`select * from adminpoint.projects`).length,0);await tx`reset role`;await tx`update adminpoint.profiles set blocked=false where id=${user}`;});
 await t.test('složeni FK blokira miješanje organizacije i projekta čak i owneru',async()=>{await assert.rejects(tx.savepoint(async sp=>{await sp`insert into adminpoint.settings(organization_id,project_id,key) values(${a},${q},'mixed')`;}),{code:'23503'});});
 await t.test('audit bilježi stvarni upis bez sadržaja zapisa',async()=>{const entries=await tx`select action,actor_id from adminpoint.audit_logs where project_id=${p} and action='settings.update'`;assert.ok(entries.some(e=>e.actor_id===user));});
 await t.test('opoziv članstva ukida pristup',async()=>{await tx`update adminpoint.memberships set active=false where user_id=${user}`;await asUser(user);assert.equal((await tx`select * from adminpoint.projects`).length,0);await tx`reset role`;await tx`update adminpoint.memberships set active=true where user_id=${user}`;});
 await t.test('arhivirani projekt nije dostupan članu',async()=>{await tx`update adminpoint.projects set status='archived' where id=${p}`;await asUser(user);assert.equal((await tx`select * from adminpoint.settings`).length,0);await tx`reset role`;await tx`update adminpoint.projects set status='active' where id=${p}`;});
 await t.test('neverificirana domena ne može biti aktivna',async()=>{await assert.rejects(tx.savepoint(async sp=>{await sp`insert into adminpoint.domains(organization_id,project_id,hostname,active) values(${a},${p},'test.example.com',true)`;}),{code:'23514'});});
 throw new Error('rollback_test_fixtures');
 }).catch(e=>{if(e.message!=='rollback_test_fixtures')throw e;});
 } finally {await sql.end();}
});
