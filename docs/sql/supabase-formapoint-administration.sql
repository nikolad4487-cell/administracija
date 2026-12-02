-- AdmiNova SQL Editor ONLY. Enables complete FormaPoint UI/proxy for the requested owner. No source database migration.
-- AdmiNova: development project installation via Supabase SQL Editor.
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

-- 0001_foundation.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0001_foundation.sql';
 if found then
  if previous_checksum <> 'bc77d9003dfff44ab9aa40c91578364d23eb28d61563af9dc1661fa994fc4eb5' then
   raise exception 'Checksum migracije se razlikuje: 0001_foundation.sql';
  end if;
 else
  execute '-- Only infrastructure. Business tenancy and Auth belong to phases 2–3.
create table adminpoint_meta.installation (
 id boolean primary key default true check (id),
 created_at timestamptz not null default now(),
 application text not null check (application = ''adminpoint-360'')
);
insert into adminpoint_meta.installation (application) values (''adminpoint-360'');
alter table adminpoint_meta.installation enable row level security;
revoke all on schema adminpoint_meta from public;
revoke all on all tables in schema adminpoint_meta from public;
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0001_foundation.sql','bc77d9003dfff44ab9aa40c91578364d23eb28d61563af9dc1661fa994fc4eb5');
 end if;
end $ap360_migration$;

-- 0002_tenant_core.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0002_tenant_core.sql';
 if found then
  if previous_checksum <> 'c86a7967a281dff17de55dbd4fcbcf2e102c5503f3d9e7da6eb787e7a05ea27e' then
   raise exception 'Checksum migracije se razlikuje: 0002_tenant_core.sql';
  end if;
 else
  execute '-- Phase 2: private multi-tenant core. Never expose this schema via PostgREST.
create schema adminpoint;
revoke all on schema adminpoint from public;
do $$ begin
 if not exists(select 1 from pg_roles where rolname=''adminpoint_user'') then
 create role adminpoint_user nologin nosuperuser nobypassrls;
 end if;
end $$;
grant usage on schema adminpoint to adminpoint_user;
create table adminpoint.profiles(id uuid primary key, display_name text not null, blocked boolean not null default false);
create table adminpoint.organizations(id uuid primary key default gen_random_uuid(), name text not null check(length(name) between 1 and 200));
create table adminpoint.projects(
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references adminpoint.organizations,
 name text not null, description text not null default '''', business_type text not null default ''general'',
 mode text not null default ''standalone'' check(mode in (''standalone'',''adapter'')),
 status text not null default ''active'' check(status in (''active'',''inactive'',''archived'')),
 logo_path text, colors jsonb not null default ''{}'', login_branding jsonb not null default ''{}'',
 currency text not null default ''EUR'', language text not null default ''hr'', timezone text not null default ''Europe/Zagreb'',
 unique(organization_id,id)
);
create table adminpoint.roles(id uuid primary key default gen_random_uuid(), organization_id uuid not null, project_id uuid not null, name text not null,
 unique(organization_id,project_id,id), unique(project_id,name), foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id));
create table adminpoint.permissions(code text primary key);
insert into adminpoint.permissions values (''project.read''),(''project.manage''),(''settings.read''),(''settings.write''),(''documents.read''),(''documents.write''),(''audit.read'');
create table adminpoint.role_permissions(organization_id uuid not null, project_id uuid not null, role_id uuid not null, permission text not null references adminpoint.permissions,
 primary key(role_id,permission), foreign key(organization_id,project_id,role_id) references adminpoint.roles(organization_id,project_id,id));
create table adminpoint.memberships(organization_id uuid not null, project_id uuid not null, user_id uuid not null references adminpoint.profiles, role_id uuid not null, active boolean not null default true,
 primary key(project_id,user_id), foreign key(organization_id,project_id,role_id) references adminpoint.roles(organization_id,project_id,id));
create table adminpoint.modules(code text primary key, name text not null, version text not null default ''0.1.0'');
create table adminpoint.enabled_modules(organization_id uuid not null, project_id uuid not null, module_code text not null references adminpoint.modules, enabled boolean not null default false,
 primary key(project_id,module_code),foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id));
create table adminpoint.domains(id uuid primary key default gen_random_uuid(), organization_id uuid not null, project_id uuid not null,
 hostname text not null unique check(hostname=lower(hostname) and hostname !~ ''[/@: ]''), verification_token text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text,''-'',''''),
 verified_at timestamptz, active boolean not null default false, check(not active or verified_at is not null),
 foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id));
create table adminpoint.settings(id uuid primary key default gen_random_uuid(), organization_id uuid not null, project_id uuid not null, key text not null, value jsonb not null default ''{}'', foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id));
create table adminpoint.integrations(id uuid primary key default gen_random_uuid(), organization_id uuid not null, project_id uuid not null, adapter text not null, enabled boolean not null default false, configuration jsonb not null default ''{}'', foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id));
create table adminpoint.notifications(id uuid primary key default gen_random_uuid(), organization_id uuid not null, project_id uuid not null, recipient_id uuid not null references adminpoint.profiles, message text not null, read_at timestamptz, foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id));
create table adminpoint.audit_logs(id uuid primary key default gen_random_uuid(), organization_id uuid not null, project_id uuid not null, actor_id uuid references adminpoint.profiles, action text not null, created_at timestamptz not null default now(), foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id));
create table adminpoint.security_events(id uuid primary key default gen_random_uuid(), organization_id uuid not null, project_id uuid not null, event text not null, created_at timestamptz not null default now(), foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id));
create table adminpoint.automations(id uuid primary key default gen_random_uuid(), organization_id uuid not null, project_id uuid not null, name text not null, enabled boolean not null default false, definition jsonb not null default ''{}'', foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id));
create table adminpoint.documents(id uuid primary key default gen_random_uuid(), organization_id uuid not null, project_id uuid not null, storage_key uuid not null default gen_random_uuid() unique, filename text not null, mime_type text not null, size_bytes bigint not null check(size_bytes between 1 and 10485760), foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id));
create function adminpoint.actor() returns uuid language sql stable as $$ select nullif(current_setting(''adminpoint.user_id'',true),'''')::uuid $$;
create function adminpoint.allowed(org uuid, project uuid, perm text) returns boolean language sql stable security definer set search_path = pg_catalog, adminpoint as $$
 select exists(select 1 from adminpoint.memberships m
 join adminpoint.profiles u on u.id=m.user_id
 join adminpoint.projects p on p.id=m.project_id and p.organization_id=m.organization_id
 join adminpoint.role_permissions rp on rp.role_id=m.role_id and rp.project_id=m.project_id and rp.organization_id=m.organization_id
 where m.user_id=adminpoint.actor() and not u.blocked and m.active and p.status=''active''
 and m.organization_id=org and m.project_id=project and rp.permission=perm)
$$;
revoke all on function adminpoint.allowed(uuid,uuid,text) from public;
grant execute on function adminpoint.allowed(uuid,uuid,text) to adminpoint_user;
alter table adminpoint.profiles enable row level security;
grant select on adminpoint.profiles to adminpoint_user;
alter table adminpoint.organizations enable row level security;
grant select on adminpoint.organizations to adminpoint_user;
alter table adminpoint.projects enable row level security;
grant select on adminpoint.projects to adminpoint_user;
alter table adminpoint.roles enable row level security;
grant select on adminpoint.roles to adminpoint_user;
alter table adminpoint.permissions enable row level security;
grant select on adminpoint.permissions to adminpoint_user;
alter table adminpoint.role_permissions enable row level security;
grant select on adminpoint.role_permissions to adminpoint_user;
alter table adminpoint.memberships enable row level security;
grant select on adminpoint.memberships to adminpoint_user;
alter table adminpoint.modules enable row level security;
grant select on adminpoint.modules to adminpoint_user;
alter table adminpoint.enabled_modules enable row level security;
grant select on adminpoint.enabled_modules to adminpoint_user;
alter table adminpoint.domains enable row level security;
grant select on adminpoint.domains to adminpoint_user;
alter table adminpoint.settings enable row level security;
grant select on adminpoint.settings to adminpoint_user;
alter table adminpoint.integrations enable row level security;
grant select on adminpoint.integrations to adminpoint_user;
alter table adminpoint.notifications enable row level security;
grant select on adminpoint.notifications to adminpoint_user;
alter table adminpoint.audit_logs enable row level security;
grant select on adminpoint.audit_logs to adminpoint_user;
alter table adminpoint.security_events enable row level security;
grant select on adminpoint.security_events to adminpoint_user;
alter table adminpoint.automations enable row level security;
grant select on adminpoint.automations to adminpoint_user;
alter table adminpoint.documents enable row level security;
grant select on adminpoint.documents to adminpoint_user;
create policy self on adminpoint.profiles for select to adminpoint_user using(id=adminpoint.actor() and not blocked);
create policy visible on adminpoint.organizations for select to adminpoint_user using(exists(select 1 from adminpoint.projects p where p.organization_id=organizations.id));
create policy visible on adminpoint.projects for select to adminpoint_user using(adminpoint.allowed(organization_id,id,''project.read''));
create policy visible on adminpoint.memberships for select to adminpoint_user using(user_id=adminpoint.actor() and adminpoint.allowed(organization_id,project_id,''project.read''));
create policy visible on adminpoint.permissions for select to adminpoint_user using(true);
create policy visible on adminpoint.modules for select to adminpoint_user using(true);
create policy visible on adminpoint.roles for select to adminpoint_user using(adminpoint.allowed(organization_id,project_id,''project.read''));
create policy visible on adminpoint.role_permissions for select to adminpoint_user using(adminpoint.allowed(organization_id,project_id,''project.read''));
create policy visible on adminpoint.enabled_modules for select to adminpoint_user using(adminpoint.allowed(organization_id,project_id,''project.read''));
create policy visible on adminpoint.domains for select to adminpoint_user using(adminpoint.allowed(organization_id,project_id,''project.read''));
create policy visible on adminpoint.integrations for select to adminpoint_user using(adminpoint.allowed(organization_id,project_id,''project.read''));
create policy visible on adminpoint.automations for select to adminpoint_user using(adminpoint.allowed(organization_id,project_id,''project.read''));
create policy visible on adminpoint.notifications for select to adminpoint_user using(adminpoint.allowed(organization_id,project_id,''project.read'') and recipient_id=adminpoint.actor());
create policy visible on adminpoint.audit_logs for select to adminpoint_user using(adminpoint.allowed(organization_id,project_id,''audit.read''));
create policy visible on adminpoint.security_events for select to adminpoint_user using(adminpoint.allowed(organization_id,project_id,''audit.read''));
create policy visible on adminpoint.settings for select to adminpoint_user using(adminpoint.allowed(organization_id,project_id,''settings.read''));
create policy visible on adminpoint.documents for select to adminpoint_user using(adminpoint.allowed(organization_id,project_id,''documents.read'') and exists(select 1 from adminpoint.enabled_modules e where e.project_id=documents.project_id and e.module_code=''documents'' and e.enabled));
grant insert,update,delete on adminpoint.settings to adminpoint_user;
create policy create_record on adminpoint.settings for insert to adminpoint_user with check(adminpoint.allowed(organization_id,project_id,''settings.write''));
create policy update_record on adminpoint.settings for update to adminpoint_user using(adminpoint.allowed(organization_id,project_id,''settings.write'')) with check(adminpoint.allowed(organization_id,project_id,''settings.write''));
create policy delete_record on adminpoint.settings for delete to adminpoint_user using(adminpoint.allowed(organization_id,project_id,''settings.write''));
grant insert,update,delete on adminpoint.documents to adminpoint_user;
create policy create_record on adminpoint.documents for insert to adminpoint_user with check(adminpoint.allowed(organization_id,project_id,''documents.write'') and exists(select 1 from adminpoint.enabled_modules e where e.project_id=documents.project_id and e.module_code=''documents'' and e.enabled));
create policy update_record on adminpoint.documents for update to adminpoint_user using(adminpoint.allowed(organization_id,project_id,''documents.write'') and exists(select 1 from adminpoint.enabled_modules e where e.project_id=documents.project_id and e.module_code=''documents'' and e.enabled)) with check(adminpoint.allowed(organization_id,project_id,''documents.write'') and exists(select 1 from adminpoint.enabled_modules e where e.project_id=documents.project_id and e.module_code=''documents'' and e.enabled));
create policy delete_record on adminpoint.documents for delete to adminpoint_user using(adminpoint.allowed(organization_id,project_id,''documents.write'') and exists(select 1 from adminpoint.enabled_modules e where e.project_id=documents.project_id and e.module_code=''documents'' and e.enabled));
create index on adminpoint.projects(organization_id,id);
create index on adminpoint.memberships(organization_id,project_id);
create index on adminpoint.role_permissions(organization_id,project_id);
create index on adminpoint.roles(organization_id,project_id);
create index on adminpoint.enabled_modules(organization_id,project_id);
create index on adminpoint.domains(organization_id,project_id);
create index on adminpoint.settings(organization_id,project_id);
create index on adminpoint.integrations(organization_id,project_id);
create index on adminpoint.notifications(organization_id,project_id);
create index on adminpoint.audit_logs(organization_id,project_id);
create index on adminpoint.security_events(organization_id,project_id);
create index on adminpoint.automations(organization_id,project_id);
create index on adminpoint.documents(organization_id,project_id);
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0002_tenant_core.sql','c86a7967a281dff17de55dbd4fcbcf2e102c5503f3d9e7da6eb787e7a05ea27e');
 end if;
end $ap360_migration$;

-- 0003_audit.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0003_audit.sql';
 if found then
  if previous_checksum <> '9ac33948936f404cde979c7587a2a05682b60367349ea4fe15982d3a98af1547' then
   raise exception 'Checksum migracije se razlikuje: 0003_audit.sql';
  end if;
 else
  execute '-- Append-only audit records. No payloads, credentials or business content.
create function adminpoint.record_change() returns trigger language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare item record;
begin
 if TG_OP=''DELETE'' then item:=old; else item:=new; end if;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action)
 values(item.organization_id,item.project_id,adminpoint.actor(),TG_TABLE_NAME || ''.'' || lower(TG_OP));
 if TG_OP=''DELETE'' then return old; else return new; end if;
end $$;
revoke all on function adminpoint.record_change() from public;
create trigger audit_settings after insert or update or delete on adminpoint.settings for each row execute function adminpoint.record_change();
create trigger audit_documents after insert or update or delete on adminpoint.documents for each row execute function adminpoint.record_change();
create trigger audit_memberships after insert or update or delete on adminpoint.memberships for each row execute function adminpoint.record_change();
create trigger audit_roles after insert or update or delete on adminpoint.role_permissions for each row execute function adminpoint.record_change();
create trigger audit_modules after insert or update or delete on adminpoint.enabled_modules for each row execute function adminpoint.record_change();
create trigger audit_domains after insert or update or delete on adminpoint.domains for each row execute function adminpoint.record_change();
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0003_audit.sql','9ac33948936f404cde979c7587a2a05682b60367349ea4fe15982d3a98af1547');
 end if;
end $ap360_migration$;

-- 0004_document_storage.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0004_document_storage.sql';
 if found then
  if previous_checksum <> 'a74cd77aff7224f5d9b3791cf736158bad20921b2703244b5dddd313a2f4c52e' then
   raise exception 'Checksum migracije se razlikuje: 0004_document_storage.sql';
  end if;
 else
  execute '-- Existing metadata is not proof of a successfully uploaded object.
alter table adminpoint.documents add column upload_state text not null default ''pending''
 check(upload_state in (''pending'',''available''));
create function adminpoint.keep_document_identity() returns trigger language plpgsql set search_path=pg_catalog as $$
begin
 if (new.organization_id,new.project_id,new.storage_key,new.filename,new.mime_type,new.size_bytes)
 is distinct from (old.organization_id,old.project_id,old.storage_key,old.filename,old.mime_type,old.size_bytes) then
  raise exception ''Identitet i svojstva datoteke su nepromjenjivi.'' using errcode=''23514'';
 end if;
 return new;
end $$;
revoke all on function adminpoint.keep_document_identity() from public;
create trigger immutable_document_identity before update on adminpoint.documents for each row execute function adminpoint.keep_document_identity();
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0004_document_storage.sql','a74cd77aff7224f5d9b3791cf736158bad20921b2703244b5dddd313a2f4c52e');
 end if;
end $ap360_migration$;

-- 0005_auth_sessions.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0005_auth_sessions.sql';
 if found then
  if previous_checksum <> '859385544e455d7e4eb1702c1b5cf3c8f1fe75b203ab49358e86755dbbaba42b' then
   raise exception 'Checksum migracije se razlikuje: 0005_auth_sessions.sql';
  end if;
 else
  execute '-- Phase 3: self-service profile and app-enforced session revocation.
alter table adminpoint.profiles add column sessions_revoked_before timestamptz not null default ''epoch'';
grant insert(id,display_name),update(display_name) on adminpoint.profiles to adminpoint_user;
create policy create_self_profile on adminpoint.profiles for insert to adminpoint_user with check(id=adminpoint.actor() and not blocked);
create policy update_self_profile on adminpoint.profiles for update to adminpoint_user using(id=adminpoint.actor() and not blocked) with check(id=adminpoint.actor() and not blocked);
create table adminpoint.auth_events(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references adminpoint.profiles,
 kind text not null check(kind in (''signed_in'',''refreshed'',''signed_out'',''all_sessions_revoked'',''password_changed'')),
 created_at timestamptz not null default now()
);
alter table adminpoint.auth_events enable row level security;
grant select,insert on adminpoint.auth_events to adminpoint_user;
create policy own_auth_events on adminpoint.auth_events for select to adminpoint_user using(user_id=adminpoint.actor() and exists(select 1 from adminpoint.profiles p where p.id=user_id and not p.blocked));
create policy record_own_auth_event on adminpoint.auth_events for insert to adminpoint_user with check(user_id=adminpoint.actor() and exists(select 1 from adminpoint.profiles p where p.id=user_id and not p.blocked));
create index on adminpoint.auth_events(user_id,created_at desc);
create function adminpoint.revoke_my_sessions() returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
begin
 update adminpoint.profiles set sessions_revoked_before=clock_timestamp() where id=adminpoint.actor() and not blocked;
 if not found then raise exception ''Profile unavailable'' using errcode=''42501'';end if;
 insert into adminpoint.auth_events(user_id,kind) values(adminpoint.actor(),''all_sessions_revoked'');
end $$;
revoke all on function adminpoint.revoke_my_sessions() from public;
grant execute on function adminpoint.revoke_my_sessions() to adminpoint_user;
create table adminpoint.auth_sessions(id uuid primary key,user_id uuid not null references adminpoint.profiles,created_at timestamptz not null default now(),revoked_at timestamptz);
alter table adminpoint.auth_sessions enable row level security;
grant select,insert on adminpoint.auth_sessions to adminpoint_user;
create policy own_sessions on adminpoint.auth_sessions for select to adminpoint_user using(user_id=adminpoint.actor());
create policy create_own_session on adminpoint.auth_sessions for insert to adminpoint_user with check(user_id=adminpoint.actor() and revoked_at is null);
create or replace function adminpoint.revoke_my_sessions() returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
begin
 update adminpoint.profiles set sessions_revoked_before=clock_timestamp() where id=adminpoint.actor() and not blocked;
 if not found then raise exception ''Profile unavailable'' using errcode=''42501'';end if;
 update adminpoint.auth_sessions set revoked_at=clock_timestamp() where user_id=adminpoint.actor() and revoked_at is null;
 insert into adminpoint.auth_events(user_id,kind) values(adminpoint.actor(),''all_sessions_revoked'');
end $$;
create function adminpoint.revoke_my_session(session_id uuid) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
begin
 update adminpoint.auth_sessions set revoked_at=clock_timestamp() where id=session_id and user_id=adminpoint.actor() and revoked_at is null;
 insert into adminpoint.auth_events(user_id,kind) select adminpoint.actor(),''signed_out'' where exists(select 1 from adminpoint.profiles where id=adminpoint.actor() and not blocked);
end $$;
revoke all on function adminpoint.revoke_my_session(uuid) from public;
grant execute on function adminpoint.revoke_my_session(uuid) to adminpoint_user;
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0005_auth_sessions.sql','859385544e455d7e4eb1702c1b5cf3c8f1fe75b203ab49358e86755dbbaba42b');
 end if;
end $ap360_migration$;

-- 0006_module_registry.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0006_module_registry.sql';
 if found then
  if previous_checksum <> '400f487e8806c5725e2e8b3d4b201e69510bc9e8c8384437998461b464fe7b7d' then
   raise exception 'Checksum migracije se razlikuje: 0006_module_registry.sql';
  end if;
 else
  execute '-- Module catalogue and audited project-scoped activation. No grants to business data.
alter table adminpoint.modules
 add column description text not null default '''',
 add column category text not null default ''Ostalo'',
 add column icon text not null default ''blocks'',
 add column status text not null default ''planned'' check(status in (''planned'',''available'')),
 add column development_phase integer not null default 4 check(development_phase between 1 and 12),
 add column dependencies text[] not null default ''{}'',
 add column required_permissions text[] not null default ''{}'';
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''dashboard'',''Nadzorna ploča'',''Pregled poslovanja i pokazatelji iz aktiviranih modula.'',''Poslovanje'',''planned'',5,array[]::text[],array[''project.read'']::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''clients'',''CRM i klijenti'',''Kontakti, tvrtke, prodajne prilike i povijest poslovanja.'',''Poslovanje'',''planned'',5,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''email'',''Poslovna e-pošta'',''Sandučići, poruke, predlošci i dodjela zaposlenicima.'',''Komunikacija'',''planned'',5,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''documents'',''Dokumenti'',''Privatni prijenos, popis i preuzimanje PDF, TXT, CSV, PNG i JPEG datoteka do 2 MiB.'',''Poslovanje'',''available'',5,array[]::text[],array[''documents.read'',''documents.write'']::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''registry'',''Urudžbeni zapisnik'',''Evidencija predmeta, dokumentacije i rokova obrade.'',''Poslovanje'',''planned'',5,array[''documents'']::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''contracts'',''Ugovori'',''Ugovorne strane, obveze, rokovi i privitci.'',''Poslovanje'',''planned'',5,array[''clients'',''documents'']::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''finance'',''Financije'',''Prihodi, rashodi, transakcije i novčani tok.'',''Financije'',''planned'',6,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''invoices'',''Računi i ponude'',''Ponude, predračuni, računi i evidencija naplate.'',''Financije'',''planned'',6,array[''clients'']::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''accounting'',''Računovodstvo'',''Kontni plan, uravnotežena knjiženja i izvještaji.'',''Financije'',''planned'',6,array[''finance'']::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''catalog'',''Proizvodi i usluge'',''Usluge, kategorije, cjenici, paketi i varijante.'',''Prodaja'',''planned'',6,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''orders'',''Narudžbe'',''Narudžbe, statusi, zaključani iznosi i isporuka.'',''Prodaja'',''planned'',6,array[''clients'',''catalog'']::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''procurement'',''Nabava i dobavljači'',''Narudžbenice, dobavljači i odobravanje nabave.'',''Poslovanje'',''planned'',6,array[''clients'']::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''inventory'',''Skladište'',''Lokacije, zalihe, inventura i kretanje robe.'',''Poslovanje'',''planned'',6,array[''catalog'']::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''manufacturing'',''Proizvodnja'',''Sastavnice, radni nalozi i utrošak materijala.'',''Poslovanje'',''planned'',6,array[''inventory'']::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''assets'',''Imovina i oprema'',''Zaduženja opreme, servisi, jamstva i rashodovanje.'',''Organizacija'',''planned'',6,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''hr'',''Zaposlenici'',''Odjeli, zaposlenici, ugovori i evidencije rada.'',''Organizacija'',''planned'',7,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''projects'',''Poslovni projekti'',''Timovi, ciljevi, proračuni i projektni rokovi.'',''Organizacija'',''planned'',7,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''tasks'',''Zadaci'',''Dodjele, prioriteti, rokovi, kanban i povijest aktivnosti.'',''Organizacija'',''planned'',7,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''calendar'',''Kalendar'',''Sastanci, termini, rokovi i zajednički kalendari.'',''Organizacija'',''planned'',7,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''communications'',''Interne komunikacije'',''Razgovori, kanali i interne obavijesti.'',''Komunikacija'',''planned'',7,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''support'',''Korisnička podrška'',''Zahtjevi, prioriteti, reklamacije i SLA.'',''Podrška'',''planned'',8,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''knowledge'',''Baza znanja'',''Upute, procedure, verzije i odobravanje članaka.'',''Podrška'',''planned'',8,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''customer_portal'',''Korisnički portal'',''Vlastite narudžbe, datoteke, plaćanja i poruke klijenata.'',''Portali'',''planned'',8,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''employee_portal'',''Portal zaposlenika'',''Osobni zadaci, radni raspored i zahtjevi zaposlenika.'',''Portali'',''planned'',8,array[''hr'']::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''automation'',''Automatizacija'',''Provjerljivi okidači, zadaci i automatizirani procesi.'',''Upravljanje'',''planned'',9,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''analytics'',''Izvještaji i analitika'',''Poslovni izvještaji i izvoz uz provjeru ovlasti.'',''Analitika'',''planned'',9,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''custom_fields'',''Prilagođena polja'',''Dodatna polja i validacija po modulu.'',''Upravljanje'',''planned'',9,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''access'',''Korisnici i ovlasti'',''Članstva, uloge i kontrola pristupa.'',''Upravljanje'',''planned'',9,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''audit'',''Revizijski zapisi'',''Pregled promjena i sigurnosnih događaja.'',''Upravljanje'',''planned'',9,array[]::text[],array[''audit.read'']::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''settings'',''Postavke'',''Projektne i organizacijske postavke.'',''Upravljanje'',''planned'',9,array[]::text[],array[''settings.read'',''settings.write'']::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''promotions'',''Popusti i promocije'',''Kuponi, osobne i rođendanske akcije te pravila plaćanja.'',''Prodaja'',''planned'',6,array[''catalog'']::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''payments'',''Plaćanja i naknade'',''Metode plaćanja, naknade, predujmovi i rokovi konačne uplate.'',''Financije'',''planned'',6,array[''orders'']::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''content'',''Stranice i portfolio'',''Sadržaj stranica, portfolio i prikazi isporučenih radova.'',''Sadržaj'',''planned'',5,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''newsletter'',''Newsletter'',''Pretplatnici, privole, kampanje i odjava.'',''Komunikacija'',''planned'',5,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''seo'',''SEO centar'',''Metapodaci, indeksiranje i provjera javnog sadržaja.'',''Sadržaj'',''planned'',9,array[''content'']::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''branding'',''Vizualni identitet'',''Boje, logotipi, poveznice i izgled javnog portala.'',''Sadržaj'',''planned'',5,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;
insert into adminpoint.modules(code,name,description,category,status,development_phase,dependencies,required_permissions) values(''formapoint'',''FormaPoint adapter'',''Kontrolirano povezivanje zasebnog FormaPoint sustava nakon provjere ugovora API-ja.'',''Integracije'',''planned'',11,array[]::text[],array[]::text[]) on conflict(code) do update set name=excluded.name,description=excluded.description,category=excluded.category,status=excluded.status,development_phase=excluded.development_phase,dependencies=excluded.dependencies,required_permissions=excluded.required_permissions;

-- Callers cannot write the global catalogue or activation rows directly.
create function adminpoint.set_project_module(project uuid, module text, activate boolean) returns void
 language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare org uuid; dependency text;
begin
 perform pg_advisory_xact_lock(hashtextextended(''adminpoint.modules:''||project::text,0));
 select organization_id into org from adminpoint.projects where id=project;
 if org is null or not adminpoint.allowed(org,project,''project.read'') or not adminpoint.allowed(org,project,''project.manage'') then
  raise exception ''Project unavailable'' using errcode=''42501'';
 end if;
 if not exists(select 1 from adminpoint.modules where code=module and status=''available'') then
  raise exception ''Module unavailable'' using errcode=''22023'';
 end if;
 if activate then
  for dependency in select unnest(dependencies) from adminpoint.modules where code=module loop
   if not exists(select 1 from adminpoint.enabled_modules e join adminpoint.modules m on m.code=e.module_code where e.project_id=project and e.module_code=dependency and e.enabled and m.status=''available'') then
    raise exception ''Dependency unavailable'' using errcode=''22023'';
   end if;
  end loop;
 else
  if exists(select 1 from adminpoint.enabled_modules e join adminpoint.modules m on m.code=e.module_code where e.project_id=project and e.enabled and module=any(m.dependencies)) then
   raise exception ''Module has enabled dependents'' using errcode=''22023'';
  end if;
 end if;
 insert into adminpoint.enabled_modules(organization_id,project_id,module_code,enabled)
 values(org,project,module,activate) on conflict(project_id,module_code) do update set enabled=excluded.enabled;
end $$;
revoke all on function adminpoint.set_project_module(uuid,text,boolean) from public;
grant execute on function adminpoint.set_project_module(uuid,text,boolean) to adminpoint_user;
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0006_module_registry.sql','400f487e8806c5725e2e8b3d4b201e69510bc9e8c8384437998461b464fe7b7d');
 end if;
end $ap360_migration$;

-- 0007_formapoint_readonly.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0007_formapoint_readonly.sql';
 if found then
  if previous_checksum <> 'ecbbd037f1fd9f3622ba1280a7a8fcfc6ff59b9acdb2b28a0051eed23c075240' then
   raise exception 'Checksum migracije se razlikuje: 0007_formapoint_readonly.sql';
  end if;
 else
  execute '-- Per-user, per-local-session, per-project remote session registry. Stores hashes, never provider tokens/passwords.
create table adminpoint.formapoint_sessions(
 token_hash text primary key check(token_hash ~ ''^[0-9a-f]{64}$''),
 organization_id uuid not null,project_id uuid not null,user_id uuid not null references adminpoint.profiles,
 local_session_id uuid not null,remote_user_id uuid not null,
 created_at timestamptz not null default now(),expires_at timestamptz not null,revoked_at timestamptz,
 check(expires_at>created_at and expires_at<=created_at+interval ''1 hour''),
 foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id)
);
alter table adminpoint.formapoint_sessions enable row level security;
grant select on adminpoint.formapoint_sessions to adminpoint_user;
create function adminpoint.formapoint_allowed(project uuid) returns boolean language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select exists(select 1 from adminpoint.projects p
 join adminpoint.enabled_modules e on e.project_id=p.id and e.organization_id=p.organization_id and e.module_code=''formapoint'' and e.enabled
 join adminpoint.integrations i on i.project_id=p.id and i.organization_id=p.organization_id and i.adapter=''formapoint'' and i.enabled
 where p.id=project and p.mode=''adapter'' and i.configuration->>''source_origin''=''https://heseilggogbtmqeuwlku.supabase.co''
 and i.configuration->>''read_only''=''true'' and adminpoint.allowed(p.organization_id,p.id,''project.read'') and adminpoint.allowed(p.organization_id,p.id,''project.manage''))
$$;
revoke all on function adminpoint.formapoint_allowed(uuid) from public;
grant execute on function adminpoint.formapoint_allowed(uuid) to adminpoint_user;
create policy own on adminpoint.formapoint_sessions for select to adminpoint_user using(user_id=adminpoint.actor() and adminpoint.formapoint_allowed(project_id));
create function adminpoint.record_formapoint_event(project uuid, event text) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare org uuid;
begin
 if not adminpoint.formapoint_allowed(project) then raise exception ''Integration unavailable'' using errcode=''42501'';end if;
 if event not in (''connect'',''disconnect'',''verify'') and event !~ ''^read_(services|categories|packages|orders|quotes|payments|promotions|users|support|inquiries|pages|portfolio|newsletter|seo|audit)_(started|succeeded|failed)$'' then raise exception ''Invalid event'' using errcode=''22023'';end if;
 select organization_id into org from adminpoint.projects where id=project;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(org,project,adminpoint.actor(),''formapoint.''||event);
end $$;
revoke all on function adminpoint.record_formapoint_event(uuid,text) from public;
grant execute on function adminpoint.record_formapoint_event(uuid,text) to adminpoint_user;
create function adminpoint.register_formapoint_session(project uuid, local_session uuid, hash text, remote_user uuid, expires timestamptz) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare org uuid;
begin
 if not adminpoint.formapoint_allowed(project) then raise exception ''Integration unavailable'' using errcode=''42501'';end if;
 select organization_id into org from adminpoint.projects where id=project;
 insert into adminpoint.formapoint_sessions(token_hash,organization_id,project_id,user_id,local_session_id,remote_user_id,expires_at) values(hash,org,project,adminpoint.actor(),local_session,remote_user,expires);
 perform adminpoint.record_formapoint_event(project,''connect'');
end $$;
revoke all on function adminpoint.register_formapoint_session(uuid,uuid,text,uuid,timestamptz) from public;
grant execute on function adminpoint.register_formapoint_session(uuid,uuid,text,uuid,timestamptz) to adminpoint_user;
create function adminpoint.revoke_formapoint_session(project uuid, local_session uuid) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
begin
 if not adminpoint.formapoint_allowed(project) then raise exception ''Integration unavailable'' using errcode=''42501'';end if;
 update adminpoint.formapoint_sessions set revoked_at=clock_timestamp() where project_id=project and user_id=adminpoint.actor() and local_session_id=local_session and revoked_at is null;
 perform adminpoint.record_formapoint_event(project,''disconnect'');
end $$;
revoke all on function adminpoint.revoke_formapoint_session(uuid,uuid) from public;
grant execute on function adminpoint.revoke_formapoint_session(uuid,uuid) to adminpoint_user;
update adminpoint.modules set name=''FormaPoint — samo čitanje'',description=''Prikaz podataka postojećeg FormaPointa uz zasebnu administratorsku prijavu. Bez poslovnih mutacija.'',status=''available'',version=''0.1.0'' where code=''formapoint'';
create function adminpoint.guard_formapoint_activation() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
begin
 if new.module_code=''formapoint'' and new.enabled and not exists(select 1 from adminpoint.projects p join adminpoint.integrations i on i.project_id=p.id and i.organization_id=p.organization_id where p.id=new.project_id and p.mode=''adapter'' and i.adapter=''formapoint'' and i.enabled and i.configuration->>''source_origin''=''https://heseilggogbtmqeuwlku.supabase.co'' and i.configuration->>''read_only''=''true'') then
  raise exception ''FormaPoint binding missing'' using errcode=''22023'';
 end if;return new;
end $$;
revoke all on function adminpoint.guard_formapoint_activation() from public;
create trigger guard_formapoint_activation before insert or update on adminpoint.enabled_modules for each row execute function adminpoint.guard_formapoint_activation();
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0007_formapoint_readonly.sql','ecbbd037f1fd9f3622ba1280a7a8fcfc6ff59b9acdb2b28a0051eed23c075240');
 end if;
end $ap360_migration$;

-- 0008_formapoint_administration.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0008_formapoint_administration.sql';
 if found then
  if previous_checksum <> '65688ecf8179222549d75f0ff3a0afc25869bee04e90632fcd1a45de17f7e0dd' then
   raise exception 'Checksum migracije se razlikuje: 0008_formapoint_administration.sql';
  end if;
 else
  execute '-- Explicit full-administration binding; the original FormaPoint continues enforcing its own RLS/ADMIN rules.
create or replace function adminpoint.formapoint_allowed(project uuid) returns boolean language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select exists(select 1 from adminpoint.projects p
 join adminpoint.enabled_modules e on e.project_id=p.id and e.organization_id=p.organization_id and e.module_code=''formapoint'' and e.enabled
 join adminpoint.integrations i on i.project_id=p.id and i.organization_id=p.organization_id and i.adapter=''formapoint'' and i.enabled
 where p.id=project and p.mode=''adapter'' and i.configuration->>''source_origin''=''https://heseilggogbtmqeuwlku.supabase.co''
 and (i.configuration->>''read_only''=''true'' or (i.configuration->>''read_only''=''false'' and i.configuration->>''access_mode''=''administration''))
 and adminpoint.allowed(p.organization_id,p.id,''project.read'') and adminpoint.allowed(p.organization_id,p.id,''project.manage''))
$$;
create function adminpoint.formapoint_admin_allowed(project uuid) returns boolean language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select adminpoint.formapoint_allowed(project) and exists(select 1 from adminpoint.integrations i where i.project_id=project and i.adapter=''formapoint'' and i.enabled and i.configuration->>''source_origin''=''https://heseilggogbtmqeuwlku.supabase.co'' and i.configuration->>''read_only''=''false'' and i.configuration->>''access_mode''=''administration'')
$$;
revoke all on function adminpoint.formapoint_admin_allowed(uuid) from public;
grant execute on function adminpoint.formapoint_admin_allowed(uuid) to adminpoint_user;
create or replace function adminpoint.guard_formapoint_activation() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
begin
 if new.module_code=''formapoint'' and new.enabled and not exists(select 1 from adminpoint.projects p join adminpoint.integrations i on i.project_id=p.id and i.organization_id=p.organization_id where p.id=new.project_id and p.mode=''adapter'' and i.adapter=''formapoint'' and i.enabled and i.configuration->>''source_origin''=''https://heseilggogbtmqeuwlku.supabase.co'' and (i.configuration->>''read_only''=''true'' or(i.configuration->>''read_only''=''false'' and i.configuration->>''access_mode''=''administration''))) then raise exception ''FormaPoint binding missing'' using errcode=''22023'';end if;return new;
end $$;
-- Fixed, payload-free audit. Requests never supply free-form audit content.
create function adminpoint.record_formapoint_admin_event(project uuid,operation text) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare org uuid;
begin
 if not adminpoint.formapoint_admin_allowed(project) then raise exception ''Administration unavailable'' using errcode=''42501'';end if;
 if operation !~ ''^(GET|HEAD|POST|PATCH|PUT|DELETE)\.[a-z_]+\.(started|succeeded|failed)$'' or length(operation)>100 then raise exception ''Invalid audit operation'' using errcode=''22023'';end if;
 select organization_id into org from adminpoint.projects where id=project;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(org,project,adminpoint.actor(),''formapoint.admin.''||operation);
end $$;
revoke all on function adminpoint.record_formapoint_admin_event(uuid,text) from public;
grant execute on function adminpoint.record_formapoint_admin_event(uuid,text) to adminpoint_user;
-- Temporary transport for uploads above the hosting request limit. No source token or password is stored.
create table adminpoint.formapoint_uploads(
 id uuid primary key default gen_random_uuid(),project_id uuid not null references adminpoint.projects,user_id uuid not null references adminpoint.profiles,
 local_session_id uuid not null,source_hash text not null check(source_hash~''^[0-9a-f]{64}$''),
 target text not null check(target=''supabase''),path text not null check(length(path)<1000),method text not null check(method in(''POST'',''PUT'')),
 content_type text not null check(length(content_type)<300 and content_type !~ E''[\r\n]''),size_bytes integer not null check(size_bytes between 1 and 23068672),
 claimed boolean not null default false,created_at timestamptz not null default now(),expires_at timestamptz not null default(now()+interval ''10 minutes'')
);
create table adminpoint.formapoint_upload_parts(upload_id uuid not null references adminpoint.formapoint_uploads on delete cascade,part integer not null check(part between 0 and 7),data bytea not null check(octet_length(data) between 1 and 3145728),primary key(upload_id,part));
alter table adminpoint.formapoint_uploads enable row level security;
alter table adminpoint.formapoint_upload_parts enable row level security;
grant select,insert,delete on adminpoint.formapoint_uploads to adminpoint_user;
grant select,insert on adminpoint.formapoint_upload_parts to adminpoint_user;
create policy own on adminpoint.formapoint_uploads for all to adminpoint_user using(user_id=adminpoint.actor() and expires_at>clock_timestamp() and adminpoint.formapoint_admin_allowed(project_id)) with check(user_id=adminpoint.actor() and expires_at<=clock_timestamp()+interval ''10 minutes'' and expires_at>clock_timestamp() and adminpoint.formapoint_admin_allowed(project_id));
create policy own on adminpoint.formapoint_upload_parts for all to adminpoint_user using(exists(select 1 from adminpoint.formapoint_uploads u where u.id=upload_id)) with check(exists(select 1 from adminpoint.formapoint_uploads u where u.id=upload_id and not u.claimed and part*3145728+octet_length(data)<=u.size_bytes));
create function adminpoint.cleanup_formapoint_uploads() returns void language sql security definer set search_path=pg_catalog,adminpoint as $$delete from adminpoint.formapoint_uploads where expires_at<=clock_timestamp()$$;
revoke all on function adminpoint.cleanup_formapoint_uploads() from public;
grant execute on function adminpoint.cleanup_formapoint_uploads() to adminpoint_user;
update adminpoint.modules set name=''FormaPoint administracija'',description=''Postojeće FormaPoint administracijske stranice i akcije uz zasebnu prijavu i eksplicitnu administratorsku konfiguraciju.'',version=''0.2.0'' where code=''formapoint'';
revoke insert on adminpoint.formapoint_uploads from adminpoint_user;
create function adminpoint.begin_formapoint_upload(project uuid,sid uuid,hash text,p_target text,p_path text,p_method text,p_type text,p_size integer) returns uuid language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare result uuid;
begin
 perform pg_advisory_xact_lock(360008);
 perform adminpoint.cleanup_formapoint_uploads();
 if not adminpoint.formapoint_admin_allowed(project) or not exists(select 1 from adminpoint.formapoint_sessions where project_id=project and user_id=adminpoint.actor() and local_session_id=sid and token_hash=hash and revoked_at is null and expires_at>clock_timestamp()) then raise exception ''Session unavailable'' using errcode=''42501'';end if;
 if p_target<>''supabase'' or p_path !~ ''^/(functions/v1/(upload|admin-tools)|storage/v1/object/)'' then raise exception ''Upload target invalid'' using errcode=''22023'';end if;
 if (select coalesce(sum(size_bytes),0) from adminpoint.formapoint_uploads)+p_size>67108864 then raise exception ''Temporary upload capacity reached'' using errcode=''54000'';end if;
 insert into adminpoint.formapoint_uploads(project_id,user_id,local_session_id,source_hash,target,path,method,content_type,size_bytes)values(project,adminpoint.actor(),sid,hash,p_target,p_path,p_method,p_type,p_size) returning id into result;
 return result;
end $$;
revoke all on function adminpoint.begin_formapoint_upload(uuid,uuid,text,text,text,text,text,integer) from public;
grant execute on function adminpoint.begin_formapoint_upload(uuid,uuid,text,text,text,text,text,integer) to adminpoint_user;
create function adminpoint.claim_formapoint_upload(item uuid,sid uuid,hash text) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
begin
 update adminpoint.formapoint_uploads set claimed=true where id=item and user_id=adminpoint.actor() and local_session_id=sid and source_hash=hash and not claimed and expires_at>clock_timestamp() and adminpoint.formapoint_admin_allowed(project_id);
 if not found then raise exception ''Upload already claimed or unavailable'' using errcode=''55000'';end if;
end $$;
revoke all on function adminpoint.claim_formapoint_upload(uuid,uuid,text) from public;
grant execute on function adminpoint.claim_formapoint_upload(uuid,uuid,text) to adminpoint_user;
-- When pg_cron is already installed, schedule cleanup without enabling a new extension/service.
do $cleanup$ begin
 if exists(select 1 from pg_extension where extname=''pg_cron'') then
  if not exists(select 1 from cron.job where jobname=''adminova-formapoint-temporary-uploads'') then
   perform cron.schedule(''adminova-formapoint-temporary-uploads'',''*/10 * * * *'',''select adminpoint.cleanup_formapoint_uploads()'');
  end if;
 end if;
end $cleanup$;
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0008_formapoint_administration.sql','65688ecf8179222549d75f0ff3a0afc25869bee04e90632fcd1a45de17f7e0dd');
 end if;
end $ap360_migration$;

-- AdmiNova SQL Editor only, as postgres. Existing AdmiNova Auth account must already exist and be confirmed.
-- This script never runs in the FormaPoint database and never creates an Auth user or sends an invitation.
do $setup$
declare owner_id uuid; matches integer; org uuid:='a60612dc-8a3c-4cd7-8270-a9b519943ca1'; project uuid:='cba6b7cd-5090-4576-9f4e-0400c388c6da'; manager uuid:='fbb10f69-e756-40fb-a624-c9d1c450444b';
begin
 select count(*) into matches from auth.users where lower(email)='admin@formapoint.online' and email_confirmed_at is not null;
 if matches<>1 then raise exception 'Potreban je tocan jedan potvrden AdmiNova Auth racun admin@formapoint.online.';end if;
 select id into owner_id from auth.users where lower(email)='admin@formapoint.online' and email_confirmed_at is not null;
 if owner_id is null then raise exception 'U AdmiNova Supabase Auth najprije kreirajte/potvrdite admin@formapoint.online. FormaPoint korisnik nije automatski AdmiNova korisnik.';end if;
 if exists(select 1 from adminpoint.profiles where id=owner_id and blocked) then raise exception 'Odabrani AdmiNova racun je blokiran.';end if;
 if exists(select 1 from adminpoint.projects where id=project and (organization_id<>org or name<>'FormaPoint' or mode<>'adapter')) then raise exception 'Postojeci projekt ne odgovara pripremljenom adapteru.';end if;
 if exists(select 1 from adminpoint.memberships where project_id=project and active and user_id<>owner_id) then raise exception 'Postojeci projekt ima drugog clana; potrebna je zasebna provjera vlasnika.';end if;
 if exists(select 1 from adminpoint.organizations where id=org and name<>'FormaPoint') then raise exception 'Postojeca organizacija ne odgovara adapteru.';end if;
 if exists(select 1 from adminpoint.roles where id=manager and (organization_id<>org or project_id<>project)) then raise exception 'Postojeca uloga ne odgovara projektu.';end if;
 insert into adminpoint.profiles(id,display_name) values(owner_id,'FormaPoint administrator') on conflict(id) do nothing;
 insert into adminpoint.organizations(id,name) values(org,'FormaPoint') on conflict(id) do nothing;
 insert into adminpoint.projects(id,organization_id,name,description,mode,business_type) values(project,org,'FormaPoint','Zaseban pristup postojecem FormaPoint sustavu, samo za citanje.','adapter','web_application') on conflict(id) do nothing;
 insert into adminpoint.roles(id,organization_id,project_id,name) values(manager,org,project,'FormaPoint administrator — povezivanje') on conflict(id) do nothing;
 insert into adminpoint.role_permissions(organization_id,project_id,role_id,permission) select org,project,manager,code from adminpoint.permissions where code in ('project.read','project.manage','audit.read') on conflict do nothing;
 insert into adminpoint.memberships(organization_id,project_id,user_id,role_id,active) values(org,project,owner_id,manager,true) on conflict(project_id,user_id) do update set role_id=excluded.role_id,active=true;
 if not exists(select 1 from adminpoint.integrations where project_id=project and adapter='formapoint') then
  insert into adminpoint.integrations(organization_id,project_id,adapter,enabled,configuration) values(org,project,'formapoint',true,'{"source_origin":"https://heseilggogbtmqeuwlku.supabase.co","read_only":true}');
 elsif not exists(select 1 from adminpoint.integrations where project_id=project and adapter='formapoint' and enabled and configuration->>'source_origin'='https://heseilggogbtmqeuwlku.supabase.co' and (configuration->>'read_only'='true' or(configuration->>'read_only'='false' and configuration->>'access_mode'='administration'))) then
  raise exception 'Postojeca integracija zahtijeva zasebnu provjeru.';
 end if;
 insert into adminpoint.enabled_modules(organization_id,project_id,module_code,enabled) values(org,project,'formapoint',true) on conflict(project_id,module_code) do update set enabled=true;
end $setup$;


-- Explicit owner-authorized upgrade of only the named FormaPoint project.
update adminpoint.integrations set configuration=configuration||'{"read_only":false,"access_mode":"administration"}'::jsonb
 where project_id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and adapter='formapoint' and enabled
 and configuration->>'source_origin'='https://heseilggogbtmqeuwlku.supabase.co';

commit;
select version from adminpoint_meta.schema_migrations order by version;
