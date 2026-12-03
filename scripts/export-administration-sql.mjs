import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const versions=['0025_administration_scopes.sql','0026_system_project_management.sql'];
const literal=s=>"'"+s.replaceAll("'","''")+"'";
const accounts=await readFile(new URL('../docs/sql/assign-administration-accounts.sql',import.meta.url),'utf8');
let result=`-- AdmiNova: administratorske uloge. Pokrenite CIJELU skriptu u AdmiNova SQL Editoru.
-- Preduvjet: migracije 0001–0024 i oba potvrđena administratorska Auth računa.
begin;
select pg_advisory_xact_lock(360001);
do $guard$ begin
 if not exists(select 1 from adminpoint_meta.schema_migrations where version='0024_brand_identity_contract.sql') then raise exception 'Najprije primijenite prethodnu AdmiNova nadogradnju.';end if;
end $guard$;
`;
for(const version of versions){
 const source=await readFile(new URL('../migrations/'+version,import.meta.url),'utf8');
 const hash=createHash('sha256').update(source).digest('hex');
 result+=`do $migration$
 declare prior text;
 begin
  select checksum into prior from adminpoint_meta.schema_migrations where version=${literal(version)};
  if found then
   if prior<>${literal(hash)} then raise exception 'Checksum migracije se razlikuje.';end if;
  else
   execute ${literal(source)};
   insert into adminpoint_meta.schema_migrations(version,checksum) values(${literal(version)},${literal(hash)});
  end if;
 end $migration$;
`;
}
result+=`${accounts}
commit;
select exists(select 1 from adminpoint.administrators a join auth.users u on u.id=a.user_id where lower(u.email)='admin@adminova.online' and a.organization_id is null and a.active) as system_administrator_ready,
 exists(select 1 from adminpoint.administrators a join auth.users u on u.id=a.user_id join adminpoint.projects p on p.organization_id=a.organization_id where lower(u.email)='admin@formapoint.online' and p.id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and a.active) as formapoint_administrator_ready,
 not exists(select 1 from adminpoint.profiles p join auth.users u on u.id=p.id where lower(u.email)='info@formapoint.online' and not p.blocked) as mailbox_without_administration,
 to_regprocedure('adminpoint.system_project_snapshot()') is not null as project_management_ready;
`;
await writeFile(new URL('../docs/sql/supabase-administration-roles.sql',import.meta.url),result);
console.log('SQL spremljen: docs/sql/supabase-administration-roles.sql');
