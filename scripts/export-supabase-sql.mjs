import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const literal = value => "'" + value.replaceAll("'", "''") + "'";
let output = `-- AdminPoint 360: development project installation via Supabase SQL Editor.
-- Generated from migrations; regenerate with npm run db:export-sql.
-- No credentials. No DROP, TRUNCATE or modification of other applications.
-- Run the ENTIRE file as the postgres operator in a separate development project.
-- Do not run individual selections. All changes are in one transaction.
begin;
select pg_advisory_xact_lock(360001);
do $ap360_guard$
begin
 if exists(select 1 from pg_namespace where nspname='adminpoint')
 and to_regclass('adminpoint_meta.schema_migrations') is null then
  raise exception 'Postojeca adminpoint shema nema evidenciju migracija. Instalacija je zaustavljena.';
 end if;
 if exists(select 1 from pg_roles where rolname='adminpoint_user' and (rolsuper or rolbypassrls or rolcanlogin)) then
  raise exception 'Postojeca adminpoint_user uloga ima nesigurne ovlasti. Instalacija je zaustavljena.';
 end if;
end $ap360_guard$;
create schema if not exists adminpoint_meta;
revoke all on schema adminpoint_meta from public;
create table if not exists adminpoint_meta.schema_migrations (
 version text primary key, checksum text not null, applied_at timestamptz not null default now()
);
alter table adminpoint_meta.schema_migrations enable row level security;
`;
const root = new URL('../migrations/', import.meta.url);
for (const name of (await readdir(root)).filter(n=>/^\d+.*\.sql$/.test(n)).sort()) {
 const source=await readFile(new URL(name,root),'utf8');
 const hash=createHash('sha256').update(source).digest('hex');
 output+=`\n-- ${name}\ndo $ap360_migration$\ndeclare previous_checksum text;\nbegin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version=${literal(name)};
 if found then
  if previous_checksum <> ${literal(hash)} then
   raise exception 'Checksum migracije se razlikuje: ${name}';
  end if;
 else
  execute ${literal(source)};
  insert into adminpoint_meta.schema_migrations(version,checksum) values(${literal(name)},${literal(hash)});
 end if;
end $ap360_migration$;\n`;
}
output+=`\ncommit;\n-- Expected: one row per migration, including 0001, 0002 and 0003.\nselect version, applied_at from adminpoint_meta.schema_migrations order by version;\n`;
const dir=new URL('../docs/sql/',import.meta.url);
await mkdir(dir,{recursive:true});
await writeFile(new URL('supabase-setup.sql',dir),output);
console.log('SQL spremljen: docs/sql/supabase-setup.sql');
