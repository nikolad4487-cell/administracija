-- AdmiNova: development project installation via Supabase SQL Editor.
-- Generated from migrations; regenerate with npm run db:export-sql.
-- No credentials. No DROP, TRUNCATE or modification of other applications.
-- Run the ENTIRE file as the postgres operator in a separate development project.
-- Do not run individual selections. All changes are in one transaction.
begin;

do $native_upgrade$ begin
 if to_regclass('adminpoint_meta.schema_migrations') is null or to_regclass('adminpoint.projects') is null then raise exception 'Ovaj bundle je nadogradnja postojece AdmiNova baze, ne FormaPoint izvornika.';end if;
 if not exists(select 1 from adminpoint.projects where id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and mode='adapter') then raise exception 'Ovo nije trazena AdmiNova baza s postojecim FormaPoint projektom.';end if;
end $native_upgrade$;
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

-- 0009_native_business_modules.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0009_native_business_modules.sql';
 if found then
  if previous_checksum <> 'f1112b8b7c980579544c017209d8d8b0f5995377eccd397d95481b52d783278c' then
   raise exception 'Checksum migracije se razlikuje: 0009_native_business_modules.sql';
  end if;
 else
  execute '-- Shared native module storage, isolated by both organization and project.
-- Source-owned FormaPoint records remain in their source database.
create table adminpoint.business_records (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null,project_id uuid not null,
 module_code text not null references adminpoint.modules(code), resource text not null check(resource~''^[a-z][a-z0-9_]{0,63}$''),
 data jsonb not null check(jsonb_typeof(data)=''object'' and octet_length(data::text)<=65536),
 revision integer not null default 1 check(revision>0), archived boolean not null default false,
 created_by uuid not null references adminpoint.profiles, created_at timestamptz not null default clock_timestamp(),updated_at timestamptz not null default clock_timestamp(),
 foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id),unique(project_id,id)
);
create index business_records_scope on adminpoint.business_records(project_id,module_code,resource,created_at desc,id) where not archived;
alter table adminpoint.business_records enable row level security;
create function adminpoint.business_allowed(org uuid,project uuid,module text,writing boolean default false) returns boolean language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select adminpoint.allowed(org,project,''project.read'') and (adminpoint.allowed(org,project,''project.manage'') or (adminpoint.allowed(org,project,''module.''||module||''.read'') and (not writing or adminpoint.allowed(org,project,''module.''||module||''.write''))))
 and exists(select 1 from adminpoint.enabled_modules e where e.organization_id=org and e.project_id=project and e.module_code=module and e.enabled)
$$;
revoke all on function adminpoint.business_allowed(uuid,uuid,text,boolean) from public;
grant execute on function adminpoint.business_allowed(uuid,uuid,text,boolean) to adminpoint_user;
grant select,insert,update on adminpoint.business_records to adminpoint_user;
create policy read_business on adminpoint.business_records for select to adminpoint_user using(adminpoint.business_allowed(organization_id,project_id,module_code));
create policy create_business on adminpoint.business_records for insert to adminpoint_user with check(adminpoint.business_allowed(organization_id,project_id,module_code,true) and created_by=adminpoint.actor());
create policy update_business on adminpoint.business_records for update to adminpoint_user using(adminpoint.business_allowed(organization_id,project_id,module_code,true)) with check(adminpoint.business_allowed(organization_id,project_id,module_code,true));
create function adminpoint.guard_business_record() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
declare parent adminpoint.business_records;ledger record;parent_key text;parent_resource text;stock numeric;
begin
 perform pg_advisory_xact_lock(hashtextextended(''adminova.business:''||new.project_id::text,0));
 if tg_op=''UPDATE'' then
  if (new.id,new.organization_id,new.project_id,new.module_code,new.resource,new.created_by,new.created_at) is distinct from (old.id,old.organization_id,old.project_id,old.module_code,old.resource,old.created_by,old.created_at) then raise exception ''Record identity immutable'' using errcode=''23514'';end if;
  if old.resource in(''invoices'',''journals'') and old.data->>''status'' in(''izdan'',''plaćen'',''storniran'',''proknjiženo'') then raise exception ''Posted document immutable'' using errcode=''23514'';end if;
  if old.resource=''stock_movements'' then raise exception ''Stock movement immutable'' using errcode=''23514'';end if;
  if old.archived then raise exception ''Archived record immutable'' using errcode=''23514'';end if;
  new.revision=old.revision+1;
 else
  new.created_by=adminpoint.actor();new.revision=1;new.created_at=clock_timestamp();
 end if;
 if new.resource in(''journal_lines'',''invoice_lines'') then
  parent_key=case when new.resource=''journal_lines'' then ''journal_id'' else ''invoice_id'' end;
  parent_resource=case when new.resource=''journal_lines'' then ''journals'' else ''invoices'' end;
  if tg_op=''UPDATE'' then
   select * into parent from adminpoint.business_records p where p.project_id=old.project_id and p.resource=parent_resource and p.id=(old.data->>parent_key)::uuid;
   if parent.data->>''status'' in(''izdan'',''plaćen'',''storniran'',''proknjiženo'') then raise exception ''Posted lines immutable'' using errcode=''23514'';end if;
  end if;
  select * into parent from adminpoint.business_records p where p.project_id=new.project_id and p.resource=parent_resource and p.id=(new.data->>parent_key)::uuid and not p.archived;
  if not found then raise exception ''Parent unavailable'' using errcode=''23503'';end if;
  if parent.data->>''status'' in(''izdan'',''plaćen'',''storniran'',''proknjiženo'') then raise exception ''Posted lines immutable'' using errcode=''23514'';end if;
 end if;
 if new.resource=''journals'' and new.data->>''status''=''proknjiženo'' then
  if tg_op=''INSERT'' then raise exception ''Draft required'' using errcode=''23514'';end if;
  select count(*) as count,coalesce(sum((data->>''debit_cents'')::numeric),0) as debit,coalesce(sum((data->>''credit_cents'')::numeric),0) as credit into ledger from adminpoint.business_records where project_id=new.project_id and resource=''journal_lines'' and data->>''journal_id''=new.id::text and not archived;
  if ledger.count<2 or ledger.debit<=0 or ledger.debit<>ledger.credit then raise exception ''Unbalanced journal'' using errcode=''23514'';end if;
 end if;
 if new.resource=''invoices'' and new.data->>''status'' in(''izdan'',''plaćen'',''storniran'') then
  if tg_op=''INSERT'' or not exists(select 1 from adminpoint.business_records r where r.project_id=new.project_id and r.resource=''invoice_lines'' and r.data->>''invoice_id''=new.id::text and not r.archived) then raise exception ''Invoice items required'' using errcode=''23514'';end if;
 end if;
 if new.resource=''stock_movements'' then
  if new.data->>''direction'' not in(''ulaz'',''izlaz'') or coalesce((new.data->>''quantity'')::numeric,0)<=0 or (new.data->>''quantity'')::numeric<>trunc((new.data->>''quantity'')::numeric) then raise exception ''Invalid stock movement'' using errcode=''23514'';end if;
  if not exists(select 1 from adminpoint.business_records r where r.project_id=new.project_id and r.resource=''locations'' and r.id=(new.data->>''location_id'')::uuid and not r.archived) or not exists(select 1 from adminpoint.business_records r where r.project_id=new.project_id and r.resource=''services'' and r.id=(new.data->>''service_id'')::uuid and not r.archived) then raise exception ''Stock reference unavailable'' using errcode=''23503'';end if;
  select coalesce(sum(case when data->>''direction''=''ulaz'' then (data->>''quantity'')::numeric else -(data->>''quantity'')::numeric end),0) into stock from adminpoint.business_records where project_id=new.project_id and resource=''stock_movements'' and data->>''service_id''=new.data->>''service_id'' and data->>''location_id''=new.data->>''location_id'' and not archived;
  if new.data->>''direction''=''izlaz'' and stock<(new.data->>''quantity'')::numeric then raise exception ''Insufficient stock'' using errcode=''23514'';end if;
 end if;
 new.updated_at=clock_timestamp();return new;
end $$;
create trigger business_record_guard before insert or update on adminpoint.business_records for each row execute function adminpoint.guard_business_record();
create function adminpoint.audit_business_record() returns trigger language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
begin
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(new.organization_id,new.project_id,adminpoint.actor(),''business.''||new.module_code||''.''||new.resource||''.''||case when tg_op=''INSERT'' then ''created'' when new.archived then ''archived'' else ''updated'' end);
 return new;
end $$;
create trigger business_record_audit after insert or update on adminpoint.business_records for each row execute function adminpoint.audit_business_record();
-- Project integration routing, never a global browser-level switch.
create table adminpoint.business_providers (
 organization_id uuid not null,project_id uuid not null,module_code text not null references adminpoint.modules,
 provider text not null check(provider=''formapoint''),primary key(project_id,module_code),
 foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id)
);
alter table adminpoint.business_providers enable row level security;
grant select on adminpoint.business_providers to adminpoint_user;
create policy project_provider on adminpoint.business_providers for select to adminpoint_user using(adminpoint.allowed(organization_id,project_id,''project.read''));
-- Only modules whose native record contracts exist are made available here. Advanced workflows have separate gates.
update adminpoint.modules set status=''available'',version=''0.3.0'',required_permissions=array[''project.read'',''project.manage'']
where code in(''clients'',''email'',''registry'',''contracts'',''finance'',''invoices'',''accounting'',''catalog'',''orders'',''procurement'',''inventory'',''manufacturing'',''assets'',''hr'',''projects'',''tasks'',''calendar'',''communications'',''support'',''knowledge'',''customer_portal'',''employee_portal'',''automation'',''analytics'',''custom_fields'',''access'',''audit'',''settings'',''promotions'',''payments'',''content'',''newsletter'',''seo'',''branding'',''dashboard'');

insert into adminpoint.permissions(code) select ''module.''||m.code||''.''||p.kind from adminpoint.modules m cross join(values(''read''),(''write'')) p(kind) on conflict do nothing;
create table adminpoint.business_operations(
 organization_id uuid not null,project_id uuid not null,request_id uuid not null,operation text not null,module_code text not null references adminpoint.modules,
 result jsonb not null,actor_id uuid not null references adminpoint.profiles,created_at timestamptz not null default clock_timestamp(),
 primary key(project_id,request_id),foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id)
);
alter table adminpoint.business_operations enable row level security;
grant select,insert on adminpoint.business_operations to adminpoint_user;
create policy own_operation on adminpoint.business_operations for all to adminpoint_user using(actor_id=adminpoint.actor() and adminpoint.business_allowed(organization_id,project_id,module_code,true)) with check(actor_id=adminpoint.actor() and adminpoint.business_allowed(organization_id,project_id,module_code,true));
create table adminpoint.business_alerts(
 id uuid primary key default gen_random_uuid(),organization_id uuid not null,project_id uuid not null,record_id uuid not null references adminpoint.business_records,
 recipient_id uuid not null references adminpoint.profiles,message text not null,created_at timestamptz not null default clock_timestamp(),read_at timestamptz,
 unique(project_id,record_id,recipient_id),foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id)
);
alter table adminpoint.business_alerts enable row level security;
grant select,insert on adminpoint.business_alerts to adminpoint_user;
create policy own_alert on adminpoint.business_alerts for select to adminpoint_user using(recipient_id=adminpoint.actor() and adminpoint.allowed(organization_id,project_id,''project.read''));
create policy create_alert on adminpoint.business_alerts for insert to adminpoint_user with check(recipient_id=adminpoint.actor() and adminpoint.business_allowed(organization_id,project_id,''automation'',true) and exists(select 1 from adminpoint.business_records r where r.id=record_id and r.project_id=business_alerts.project_id));
-- Audited role changes are limited to the caller''s own project, not the global Auth directory.
create function adminpoint.manage_business_role(project uuid,role_name text,codes text[]) returns uuid language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare org uuid;result uuid;
begin
 select organization_id into org from adminpoint.projects where id=project;
 if not adminpoint.allowed(org,project,''project.manage'') or not adminpoint.business_allowed(org,project,''access'',true) then raise exception ''Role management denied'' using errcode=''42501'';end if;
 if length(trim(role_name)) not between 1 and 100 or cardinality(codes)>200 or exists(select 1 from unnest(codes)c where not exists(select 1 from adminpoint.permissions p where p.code=c)) then raise exception ''Invalid role'' using errcode=''22023'';end if;
 insert into adminpoint.roles(organization_id,project_id,name) values(org,project,trim(role_name)) returning id into result;
 insert into adminpoint.role_permissions(organization_id,project_id,role_id,permission) select org,project,result,c from(select distinct unnest(codes)c) p;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(org,project,adminpoint.actor(),''access.role.created'');return result;
end $$;
revoke all on function adminpoint.manage_business_role(uuid,text,text[]) from public;
grant execute on function adminpoint.manage_business_role(uuid,text,text[]) to adminpoint_user;
create function adminpoint.assign_business_member(project uuid,member uuid,assigned_role uuid,enabled boolean) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare org uuid;
begin
 perform pg_advisory_xact_lock(hashtextextended(''adminova.access:''||project::text,0));
 select organization_id into org from adminpoint.projects where id=project;
 if not adminpoint.allowed(org,project,''project.manage'') or not adminpoint.business_allowed(org,project,''access'',true) then raise exception ''Member management denied'' using errcode=''42501'';end if;
 if not exists(select 1 from adminpoint.profiles where id=member and not blocked) or not exists(select 1 from adminpoint.roles where id=assigned_role and project_id=project and organization_id=org) then raise exception ''Member or role unavailable'' using errcode=''22023'';end if;
 if member=adminpoint.actor() and (not enabled or not exists(select 1 from adminpoint.role_permissions where role_id=assigned_role and permission=''project.manage'')) then
  if not exists(select 1 from adminpoint.memberships m join adminpoint.role_permissions rp on rp.role_id=m.role_id join adminpoint.profiles p on p.id=m.user_id where m.project_id=project and m.active and not p.blocked and m.user_id<>member and rp.permission=''project.manage'') then raise exception ''Last manager cannot be removed'' using errcode=''22023'';end if;
 end if;
 insert into adminpoint.memberships(organization_id,project_id,user_id,role_id,active) values(org,project,member,assigned_role,enabled) on conflict(project_id,user_id) do update set role_id=excluded.role_id,active=excluded.active;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(org,project,adminpoint.actor(),''access.member.updated'');
end $$;
revoke all on function adminpoint.assign_business_member(uuid,uuid,uuid,boolean) from public;
grant execute on function adminpoint.assign_business_member(uuid,uuid,uuid,boolean) to adminpoint_user;
create function adminpoint.business_members(project uuid) returns table(user_id uuid,display_name text,role_id uuid,role_name text,active boolean) language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select m.user_id,p.display_name,r.id,r.name,m.active from adminpoint.memberships m join adminpoint.profiles p on p.id=m.user_id join adminpoint.roles r on r.id=m.role_id
 where m.project_id=project and adminpoint.allowed(m.organization_id,project,''project.manage'') and adminpoint.business_allowed(m.organization_id,project,''access'')
$$;
revoke all on function adminpoint.business_members(uuid) from public;
grant execute on function adminpoint.business_members(uuid) to adminpoint_user;
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0009_native_business_modules.sql','f1112b8b7c980579544c017209d8d8b0f5995377eccd397d95481b52d783278c');
 end if;
end $ap360_migration$;

-- 0010_project_connections.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0010_project_connections.sql';
 if found then
  if previous_checksum <> 'ea9494505b916ed5aeb96c339600133303df68ebd0595f6499faad6046aae585' then
   raise exception 'Checksum migracije se razlikuje: 0010_project_connections.sql';
  end if;
 else
  execute '-- One delegated source connection per project. Refresh/access credentials are AES-GCM ciphertext.
create table adminpoint.project_connections(
 id uuid primary key default gen_random_uuid(),organization_id uuid not null,project_id uuid not null unique,
 provider text not null check(provider=''formapoint''),source_origin text not null check(source_origin=''https://heseilggogbtmqeuwlku.supabase.co''),
 remote_user_id uuid not null,ciphertext text not null check(length(ciphertext) between 40 and 30000),
 enabled boolean not null default true,revision integer not null default 1,configured_by uuid not null references adminpoint.profiles,
 connected_at timestamptz not null default clock_timestamp(),updated_at timestamptz not null default clock_timestamp(),
 foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id)
);
create unique index one_source_project on adminpoint.project_connections(provider,source_origin) where enabled;
alter table adminpoint.project_connections enable row level security;
grant select,insert,update on adminpoint.project_connections to adminpoint_user;
create policy own_connection on adminpoint.project_connections for all to adminpoint_user using(adminpoint.formapoint_admin_allowed(project_id)) with check(adminpoint.formapoint_admin_allowed(project_id));
create function adminpoint.guard_project_connection() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
begin
 if tg_op=''UPDATE'' then
  if(new.id,new.organization_id,new.project_id,new.provider,new.source_origin) is distinct from(old.id,old.organization_id,old.project_id,old.provider,old.source_origin) then raise exception ''Connection scope immutable'' using errcode=''23514'';end if;
  new.revision=old.revision+1;
 else new.configured_by=adminpoint.actor();new.revision=1;end if;
 new.updated_at=clock_timestamp();return new;
end $$;
create trigger project_connection_guard before insert or update on adminpoint.project_connections for each row execute function adminpoint.guard_project_connection();
-- Explicitly map the already configured FormaPoint project to native modules, never all projects.
insert into adminpoint.business_providers(organization_id,project_id,module_code,provider)
select p.organization_id,p.id,m.code,''formapoint'' from adminpoint.projects p join adminpoint.integrations i on i.project_id=p.id and i.organization_id=p.organization_id and i.adapter=''formapoint'' and i.enabled cross join adminpoint.modules m
where p.id=''cba6b7cd-5090-4576-9f4e-0400c388c6da'' and p.mode=''adapter'' and i.configuration->>''access_mode''=''administration''
and m.code in(''dashboard'',''clients'',''catalog'',''orders'',''invoices'',''payments'',''communications'',''support'',''promotions'',''content'',''newsletter'',''seo'',''branding'',''settings'',''access'',''audit'',''analytics'')
on conflict(project_id,module_code) do nothing;

insert into adminpoint.enabled_modules(organization_id,project_id,module_code,enabled) select organization_id,project_id,module_code,true from adminpoint.business_providers where project_id=''cba6b7cd-5090-4576-9f4e-0400c388c6da'' on conflict(project_id,module_code) do update set enabled=true;

create function adminpoint.ensure_formapoint_transport(project uuid,sid uuid,hash text,remote uuid,expires timestamptz) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare org uuid;
begin
 if not adminpoint.formapoint_admin_allowed(project) or not exists(select 1 from adminpoint.project_connections c where c.project_id=project and c.enabled and c.remote_user_id=remote) or expires<=clock_timestamp() or expires>clock_timestamp()+interval ''1 hour'' then raise exception ''Connection unavailable'' using errcode=''42501'';end if;
 select organization_id into org from adminpoint.projects where id=project;
 insert into adminpoint.formapoint_sessions(token_hash,organization_id,project_id,user_id,local_session_id,remote_user_id,expires_at) values(hash,org,project,adminpoint.actor(),sid,remote,expires)
 on conflict(token_hash) do update set expires_at=excluded.expires_at where formapoint_sessions.project_id=project and formapoint_sessions.user_id=adminpoint.actor() and formapoint_sessions.local_session_id=sid and formapoint_sessions.remote_user_id=remote and formapoint_sessions.revoked_at is null;
 if not found then raise exception ''Session identity conflict'' using errcode=''42501'';end if;
end $$;
revoke all on function adminpoint.ensure_formapoint_transport(uuid,uuid,text,uuid,timestamptz) from public;
grant execute on function adminpoint.ensure_formapoint_transport(uuid,uuid,text,uuid,timestamptz) to adminpoint_user;
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0010_project_connections.sql','ea9494505b916ed5aeb96c339600133303df68ebd0595f6499faad6046aae585');
 end if;
end $ap360_migration$;

-- 0011_business_invariants.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0011_business_invariants.sql';
 if found then
  if previous_checksum <> 'e80da0966dfc59d08f0b5d466908d51b5dc2da384534dca3ac5f3a048c70b3df' then
   raise exception 'Checksum migracije se razlikuje: 0011_business_invariants.sql';
  end if;
 else
  execute '-- A manual bank reference may be recorded only once per project/provider.
create unique index business_payment_reference on adminpoint.business_records(project_id,(data->>''provider''),(data->>''reference'')) where resource=''payments'' and data->>''reference'' is not null;
-- Line amounts are validated independently of the browser and cannot be negative or two-sided.
create function adminpoint.guard_business_amounts() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
declare d numeric;c numeric;
begin
 if new.resource=''journal_lines'' then
  d=coalesce((new.data->>''debit_cents'')::numeric,0);c=coalesce((new.data->>''credit_cents'')::numeric,0);
  if d<0 or c<0 or (d>0)=(c>0) or trunc(d)<>d or trunc(c)<>c then raise exception ''Invalid journal line'' using errcode=''23514'';end if;
 end if;
 if new.resource=''invoice_lines'' and (coalesce((new.data->>''quantity'')::numeric,0)<=0 or coalesce((new.data->>''unit_cents'')::numeric,-1)<0 or coalesce((new.data->>''vat_percent'')::numeric,-1) not between 0 and 100) then raise exception ''Invalid invoice line'' using errcode=''23514'';end if;
 return new;
end $$;
create trigger business_amount_guard before insert or update on adminpoint.business_records for each row execute function adminpoint.guard_business_amounts();
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0011_business_invariants.sql','e80da0966dfc59d08f0b5d466908d51b5dc2da384534dca3ac5f3a048c70b3df');
 end if;
end $ap360_migration$;

-- 0012_portal_privacy.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0012_portal_privacy.sql';
 if found then
  if previous_checksum <> 'a5ff77ad4811ebc4fb9eab4e4da1f4985f2a54775cbce583f1975441bd2c2bea' then
   raise exception 'Checksum migracije se razlikuje: 0012_portal_privacy.sql';
  end if;
 else
  execute '-- Portal members read/write their own requests; project managers administer the project queue.
drop policy read_business on adminpoint.business_records;
create policy read_business on adminpoint.business_records for select to adminpoint_user using(adminpoint.business_allowed(organization_id,project_id,module_code) and (module_code not in(''customer_portal'',''employee_portal'') or created_by=adminpoint.actor() or adminpoint.allowed(organization_id,project_id,''project.manage'')));
drop policy update_business on adminpoint.business_records;
create policy update_business on adminpoint.business_records for update to adminpoint_user using(adminpoint.business_allowed(organization_id,project_id,module_code,true) and (module_code not in(''customer_portal'',''employee_portal'') or created_by=adminpoint.actor() or adminpoint.allowed(organization_id,project_id,''project.manage''))) with check(adminpoint.business_allowed(organization_id,project_id,module_code,true) and (module_code not in(''customer_portal'',''employee_portal'') or created_by=adminpoint.actor() or adminpoint.allowed(organization_id,project_id,''project.manage'')));
create function adminpoint.portal_employee(project uuid) returns uuid language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select r.id from adminpoint.business_records r where r.project_id=project and r.resource=''employees'' and not r.archived and r.data->>''user_id''=adminpoint.actor()::text and adminpoint.business_allowed(r.organization_id,project,''employee_portal'') limit 1
$$;
revoke all on function adminpoint.portal_employee(uuid) from public;
grant execute on function adminpoint.portal_employee(uuid) to adminpoint_user;
create function adminpoint.guard_portal_request() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
begin
 if new.module_code in(''customer_portal'',''employee_portal'') and not adminpoint.allowed(new.organization_id,new.project_id,''project.manage'') then
  if tg_op=''INSERT'' and new.data->>''status''<>''zaprimljen'' then raise exception ''New portal request must be pending'' using errcode=''23514'';end if;
  if tg_op=''UPDATE'' and new.data->>''status'' is distinct from old.data->>''status'' then raise exception ''Only managers decide portal requests'' using errcode=''23514'';end if;
  if new.module_code=''employee_portal'' and (new.data->>''employee_id'')::uuid is distinct from adminpoint.portal_employee(new.project_id) then raise exception ''Employee mapping mismatch'' using errcode=''23514'';end if;
 end if;
 return new;
end $$;
create trigger portal_request_guard before insert or update on adminpoint.business_records for each row execute function adminpoint.guard_portal_request();
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0012_portal_privacy.sql','a5ff77ad4811ebc4fb9eab4e4da1f4985f2a54775cbce583f1975441bd2c2bea');
 end if;
end $ap360_migration$;

-- 0013_operation_replay_and_portal_guards.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0013_operation_replay_and_portal_guards.sql';
 if found then
  if previous_checksum <> '109368eca65342ee50719103ab181f69cbfc9f850798d8730f4c2c9ed41d526a' then
   raise exception 'Checksum migracije se razlikuje: 0013_operation_replay_and_portal_guards.sql';
  end if;
 else
  execute 'alter table adminpoint.business_operations add column request_hash text not null default '''' check(request_hash='''' or request_hash~''^[0-9a-f]{64}$'');
create or replace function adminpoint.guard_portal_request() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
declare employee uuid;
begin
 if new.module_code in(''customer_portal'',''employee_portal'') and not adminpoint.allowed(new.organization_id,new.project_id,''project.manage'') then
  if tg_op=''INSERT'' and new.data->>''status'' is distinct from ''zaprimljen'' then raise exception ''New portal request must be pending'' using errcode=''23514'';end if;
  if tg_op=''UPDATE'' and new.data->>''status'' is distinct from old.data->>''status'' then raise exception ''Only managers decide portal requests'' using errcode=''23514'';end if;
  if new.module_code=''employee_portal'' then
   employee=adminpoint.portal_employee(new.project_id);
   if employee is null or (new.data->>''employee_id'')::uuid is distinct from employee then raise exception ''Employee mapping mismatch'' using errcode=''23514'';end if;
  end if;
 end if;
 return new;
end $$;
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0013_operation_replay_and_portal_guards.sql','109368eca65342ee50719103ab181f69cbfc9f850798d8730f4c2c9ed41d526a');
 end if;
end $ap360_migration$;

-- 0014_native_dependency_closure.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0014_native_dependency_closure.sql';
 if found then
  if previous_checksum <> '6b56755466c096b747faa5ec4f31b8eb0aef884e236697585b69113424a1f55b' then
   raise exception 'Checksum migracije se razlikuje: 0014_native_dependency_closure.sql';
  end if;
 else
  execute '-- Bring the already mapped FormaPoint project to a valid dependency closure.
-- Does not enable arbitrary modules in other organizations.
with recursive dependencies(code) as (
 select module_code from adminpoint.enabled_modules where project_id=''cba6b7cd-5090-4576-9f4e-0400c388c6da'' and enabled
 union
 select unnest(m.dependencies) from dependencies d join adminpoint.modules m on m.code=d.code
)
insert into adminpoint.enabled_modules(organization_id,project_id,module_code,enabled)
select p.organization_id,p.id,d.code,true from adminpoint.projects p cross join dependencies d join adminpoint.modules m on m.code=d.code and m.status=''available''
where p.id=''cba6b7cd-5090-4576-9f4e-0400c388c6da'' and p.mode=''adapter''
on conflict(project_id,module_code) do update set enabled=true;
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0014_native_dependency_closure.sql','6b56755466c096b747faa5ec4f31b8eb0aef884e236697585b69113424a1f55b');
 end if;
end $ap360_migration$;

-- 0015_connection_audit.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0015_connection_audit.sql';
 if found then
  if previous_checksum <> '32f97a66bf7679b51c12f5f73e8b8fc61d654bb012028e9c7ddf8ae415b6a1d4' then
   raise exception 'Checksum migracije se razlikuje: 0015_connection_audit.sql';
  end if;
 else
  execute '-- Audit follows actual connection row changes; callers never insert arbitrary audit payloads.
create function adminpoint.audit_project_connection() returns trigger language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare operation text;
begin
 operation=case when tg_op=''INSERT'' then ''configured'' when new.connected_at is distinct from old.connected_at then ''configured'' when old.enabled and not new.enabled then ''disconnected'' when new.ciphertext is distinct from old.ciphertext then ''renewed'' else ''updated'' end;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(new.organization_id,new.project_id,adminpoint.actor(),''integration.formapoint.''||operation);
 return new;
end $$;
revoke all on function adminpoint.audit_project_connection() from public;
create trigger project_connection_audit after insert or update on adminpoint.project_connections for each row execute function adminpoint.audit_project_connection();
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0015_connection_audit.sql','32f97a66bf7679b51c12f5f73e8b8fc61d654bb012028e9c7ddf8ae415b6a1d4');
 end if;
end $ap360_migration$;

-- 0016_delegated_source_permissions.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0016_delegated_source_permissions.sql';
 if found then
  if previous_checksum <> '70bbb49f3c5a6f2752242be5ecbf199f0da372e8b501444cf7abce709402d7d8' then
   raise exception 'Checksum migracije se razlikuje: 0016_delegated_source_permissions.sql';
  end if;
 else
  execute '-- Configuring a connection remains project-manager-only; using a module follows its read/write grant.
create function adminpoint.source_data_allowed(project uuid) returns boolean language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select exists(select 1 from adminpoint.projects p join adminpoint.integrations i on i.project_id=p.id and i.organization_id=p.organization_id join adminpoint.enabled_modules e on e.project_id=p.id and e.module_code=''formapoint'' and e.enabled
 where p.id=project and p.mode=''adapter'' and i.adapter=''formapoint'' and i.enabled and i.configuration->>''source_origin''=''https://heseilggogbtmqeuwlku.supabase.co'' and i.configuration->>''read_only''=''false'' and i.configuration->>''access_mode''=''administration'' and adminpoint.allowed(p.organization_id,p.id,''project.read''))
$$;
create function adminpoint.source_connection_readable(project uuid) returns boolean language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select adminpoint.source_data_allowed(project) and exists(select 1 from adminpoint.business_providers b where b.project_id=project and b.provider=''formapoint'' and adminpoint.business_allowed(b.organization_id,b.project_id,b.module_code))
$$;
revoke all on function adminpoint.source_data_allowed(uuid),adminpoint.source_connection_readable(uuid) from public;
grant execute on function adminpoint.source_data_allowed(uuid),adminpoint.source_connection_readable(uuid) to adminpoint_user;
drop policy own_connection on adminpoint.project_connections;
create policy read_connection on adminpoint.project_connections for select to adminpoint_user using(adminpoint.formapoint_admin_allowed(project_id) or adminpoint.source_connection_readable(project_id));
create policy create_connection on adminpoint.project_connections for insert to adminpoint_user with check(adminpoint.formapoint_admin_allowed(project_id));
create policy update_connection on adminpoint.project_connections for update to adminpoint_user using(adminpoint.formapoint_admin_allowed(project_id)) with check(adminpoint.formapoint_admin_allowed(project_id));
create function adminpoint.refresh_project_connection(project uuid,connection uuid,expected integer,encrypted text) returns setof adminpoint.project_connections language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
begin
 if not(adminpoint.formapoint_admin_allowed(project) or adminpoint.source_connection_readable(project)) or encrypted!~''^v1\.'' then raise exception ''Connection unavailable'' using errcode=''42501'';end if;
 return query update adminpoint.project_connections set ciphertext=encrypted where id=connection and project_id=project and enabled and revision=expected returning *;
 if not found then raise exception ''Connection changed'' using errcode=''55000'';end if;
end $$;
revoke all on function adminpoint.refresh_project_connection(uuid,uuid,integer,text) from public;
grant execute on function adminpoint.refresh_project_connection(uuid,uuid,integer,text) to adminpoint_user;
drop policy own on adminpoint.formapoint_sessions;
create policy own on adminpoint.formapoint_sessions for select to adminpoint_user using(user_id=adminpoint.actor() and (adminpoint.formapoint_allowed(project_id) or adminpoint.source_connection_readable(project_id)));
create or replace function adminpoint.ensure_formapoint_transport(project uuid,sid uuid,hash text,remote uuid,expires timestamptz) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare org uuid;
begin
 if not(adminpoint.formapoint_admin_allowed(project) or adminpoint.source_connection_readable(project)) or not exists(select 1 from adminpoint.project_connections c where c.project_id=project and c.enabled and c.remote_user_id=remote) or expires<=clock_timestamp() or expires>clock_timestamp()+interval ''1 hour'' then raise exception ''Connection unavailable'' using errcode=''42501'';end if;
 select organization_id into org from adminpoint.projects where id=project;
 insert into adminpoint.formapoint_sessions(token_hash,organization_id,project_id,user_id,local_session_id,remote_user_id,expires_at) values(hash,org,project,adminpoint.actor(),sid,remote,expires)
 on conflict(token_hash) do update set expires_at=excluded.expires_at where formapoint_sessions.project_id=project and formapoint_sessions.user_id=adminpoint.actor() and formapoint_sessions.local_session_id=sid and formapoint_sessions.remote_user_id=remote and formapoint_sessions.revoked_at is null;
 if not found then raise exception ''Session identity conflict'' using errcode=''42501'';end if;
end $$;
create or replace function adminpoint.record_formapoint_admin_event(project uuid,operation text) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare org uuid;
begin
 if not(adminpoint.formapoint_admin_allowed(project) or adminpoint.source_connection_readable(project)) then raise exception ''Administration unavailable'' using errcode=''42501'';end if;
 if operation !~ ''^(GET|HEAD|POST|PATCH|PUT|DELETE)\.[a-z_]+\.(started|succeeded|failed)$'' or length(operation)>100 then raise exception ''Invalid audit operation'' using errcode=''22023'';end if;
 select organization_id into org from adminpoint.projects where id=project;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(org,project,adminpoint.actor(),''formapoint.admin.''||operation);
end $$;
drop policy own on adminpoint.formapoint_uploads;
create policy own on adminpoint.formapoint_uploads for all to adminpoint_user using(user_id=adminpoint.actor() and expires_at>clock_timestamp() and (adminpoint.formapoint_admin_allowed(project_id) or adminpoint.source_connection_readable(project_id))) with check(user_id=adminpoint.actor() and expires_at<=clock_timestamp()+interval ''10 minutes'' and expires_at>clock_timestamp() and (adminpoint.formapoint_admin_allowed(project_id) or adminpoint.source_connection_readable(project_id)));
create or replace function adminpoint.begin_formapoint_upload(project uuid,sid uuid,hash text,p_target text,p_path text,p_method text,p_type text,p_size integer) returns uuid language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare result uuid;module text;
begin
 perform pg_advisory_xact_lock(360008);perform adminpoint.cleanup_formapoint_uploads();
 module=case when p_path=''/functions/v1/upload'' then ''orders'' when p_path=''/functions/v1/admin-tools'' then ''content'' when p_path like ''/storage/v1/object/%promotion-images/%'' then ''promotions'' when p_path like ''/storage/v1/object/%payment-%'' then ''payments'' else null end;
 if not adminpoint.formapoint_admin_allowed(project) and (not adminpoint.source_connection_readable(project) or not exists(select 1 from adminpoint.business_providers b where b.project_id=project and b.module_code=module and adminpoint.business_allowed(b.organization_id,b.project_id,b.module_code,true))) then raise exception ''Upload module unavailable'' using errcode=''42501'';end if;
 if not exists(select 1 from adminpoint.formapoint_sessions where project_id=project and user_id=adminpoint.actor() and local_session_id=sid and token_hash=hash and revoked_at is null and expires_at>clock_timestamp()) then raise exception ''Session unavailable'' using errcode=''42501'';end if;
 if p_target<>''supabase'' or p_path !~ ''^/(functions/v1/(upload|admin-tools)|storage/v1/object/)'' then raise exception ''Upload target invalid'' using errcode=''22023'';end if;
 if(select coalesce(sum(size_bytes),0)from adminpoint.formapoint_uploads)+p_size>67108864 then raise exception ''Temporary upload capacity reached'' using errcode=''54000'';end if;
 insert into adminpoint.formapoint_uploads(project_id,user_id,local_session_id,source_hash,target,path,method,content_type,size_bytes)values(project,adminpoint.actor(),sid,hash,p_target,p_path,p_method,p_type,p_size) returning id into result;return result;
end $$;
create or replace function adminpoint.claim_formapoint_upload(item uuid,sid uuid,hash text) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
begin
 update adminpoint.formapoint_uploads set claimed=true where id=item and user_id=adminpoint.actor() and local_session_id=sid and source_hash=hash and not claimed and expires_at>clock_timestamp() and (adminpoint.formapoint_admin_allowed(project_id) or adminpoint.source_connection_readable(project_id));
 if not found then raise exception ''Upload already claimed or unavailable'' using errcode=''55000'';end if;
end $$;
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0016_delegated_source_permissions.sql','70bbb49f3c5a6f2752242be5ecbf199f0da372e8b501444cf7abce709402d7d8');
 end if;
end $ap360_migration$;

-- 0017_last_manager_guard.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0017_last_manager_guard.sql';
 if found then
  if previous_checksum <> '9c20a5f037525b9a9ab7e2dfea5cb2bb27e936d23aa0421d5571ba6ba4b32152' then
   raise exception 'Checksum migracije se razlikuje: 0017_last_manager_guard.sql';
  end if;
 else
  execute '-- An active project role must retain project visibility; the last usable manager cannot be removed.
create or replace function adminpoint.assign_business_member(project uuid,member uuid,assigned_role uuid,enabled boolean) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare org uuid;
begin
 perform pg_advisory_xact_lock(hashtextextended(''adminova.access:''||project::text,0));
 select organization_id into org from adminpoint.projects where id=project;
 if not adminpoint.allowed(org,project,''project.manage'') or not adminpoint.business_allowed(org,project,''access'',true) then raise exception ''Member management denied'' using errcode=''42501'';end if;
 if not exists(select 1 from adminpoint.profiles where id=member and not blocked) or not exists(select 1 from adminpoint.roles where id=assigned_role and project_id=project and organization_id=org) then raise exception ''Member or role unavailable'' using errcode=''22023'';end if;
 if enabled and not exists(select 1 from adminpoint.role_permissions where role_id=assigned_role and permission=''project.read'') then raise exception ''Active members require project read permission'' using errcode=''22023'';end if;
 if member=adminpoint.actor() and (not enabled or not exists(select 1 from adminpoint.role_permissions where role_id=assigned_role and permission=''project.manage'')) then
  if not exists(select 1 from adminpoint.memberships m join adminpoint.role_permissions rp on rp.role_id=m.role_id join adminpoint.profiles p on p.id=m.user_id where m.project_id=project and m.active and not p.blocked and m.user_id<>member and rp.permission=''project.manage'' and exists(select 1 from adminpoint.role_permissions reader where reader.role_id=m.role_id and reader.permission=''project.read'')) then raise exception ''Last manager cannot be removed'' using errcode=''22023'';end if;
 end if;
 insert into adminpoint.memberships(organization_id,project_id,user_id,role_id,active) values(org,project,member,assigned_role,enabled) on conflict(project_id,user_id) do update set role_id=excluded.role_id,active=excluded.active;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(org,project,adminpoint.actor(),''access.member.updated'');
end $$;
revoke all on function adminpoint.assign_business_member(uuid,uuid,uuid,boolean) from public;
grant execute on function adminpoint.assign_business_member(uuid,uuid,uuid,boolean) to adminpoint_user;
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0017_last_manager_guard.sql','9c20a5f037525b9a9ab7e2dfea5cb2bb27e936d23aa0421d5571ba6ba4b32152');
 end if;
end $ap360_migration$;

-- 0018_archive_restore.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0018_archive_restore.sql';
 if found then
  if previous_checksum <> 'd633aae975765f137839acf7e1c53505729ba599c886f7a7b8329cf3d300395c' then
   raise exception 'Checksum migracije se razlikuje: 0018_archive_restore.sql';
  end if;
 else
  execute '-- Restore an archived native record without changing its contents or identity.
create or replace function adminpoint.guard_business_record() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
declare parent adminpoint.business_records;ledger record;parent_key text;parent_resource text;stock numeric;
begin
 perform pg_advisory_xact_lock(hashtextextended(''adminova.business:''||new.project_id::text,0));
 if tg_op=''UPDATE'' then
  if (new.id,new.organization_id,new.project_id,new.module_code,new.resource,new.created_by,new.created_at) is distinct from (old.id,old.organization_id,old.project_id,old.module_code,old.resource,old.created_by,old.created_at) then raise exception ''Record identity immutable'' using errcode=''23514'';end if;
  if old.resource in(''invoices'',''journals'') and old.data->>''status'' in(''izdan'',''plaćen'',''storniran'',''proknjiženo'') then raise exception ''Posted document immutable'' using errcode=''23514'';end if;
  if old.resource=''stock_movements'' then raise exception ''Stock movement immutable'' using errcode=''23514'';end if;
  if old.archived and (new.archived or new.data is distinct from old.data) then raise exception ''Archived record immutable'' using errcode=''23514'';end if;
  new.revision=old.revision+1;
 else
  new.created_by=adminpoint.actor();new.revision=1;new.created_at=clock_timestamp();
 end if;
 if new.resource in(''journal_lines'',''invoice_lines'') then
  parent_key=case when new.resource=''journal_lines'' then ''journal_id'' else ''invoice_id'' end;
  parent_resource=case when new.resource=''journal_lines'' then ''journals'' else ''invoices'' end;
  if tg_op=''UPDATE'' then
   select * into parent from adminpoint.business_records p where p.project_id=old.project_id and p.resource=parent_resource and p.id=(old.data->>parent_key)::uuid;
   if parent.data->>''status'' in(''izdan'',''plaćen'',''storniran'',''proknjiženo'') then raise exception ''Posted lines immutable'' using errcode=''23514'';end if;
  end if;
  select * into parent from adminpoint.business_records p where p.project_id=new.project_id and p.resource=parent_resource and p.id=(new.data->>parent_key)::uuid and not p.archived;
  if not found then raise exception ''Parent unavailable'' using errcode=''23503'';end if;
  if parent.data->>''status'' in(''izdan'',''plaćen'',''storniran'',''proknjiženo'') then raise exception ''Posted lines immutable'' using errcode=''23514'';end if;
 end if;
 if new.resource=''journals'' and new.data->>''status''=''proknjiženo'' then
  if tg_op=''INSERT'' then raise exception ''Draft required'' using errcode=''23514'';end if;
  select count(*) as count,coalesce(sum((data->>''debit_cents'')::numeric),0) as debit,coalesce(sum((data->>''credit_cents'')::numeric),0) as credit into ledger from adminpoint.business_records where project_id=new.project_id and resource=''journal_lines'' and data->>''journal_id''=new.id::text and not archived;
  if ledger.count<2 or ledger.debit<=0 or ledger.debit<>ledger.credit then raise exception ''Unbalanced journal'' using errcode=''23514'';end if;
 end if;
 if new.resource=''invoices'' and new.data->>''status'' in(''izdan'',''plaćen'',''storniran'') then
  if tg_op=''INSERT'' or not exists(select 1 from adminpoint.business_records r where r.project_id=new.project_id and r.resource=''invoice_lines'' and r.data->>''invoice_id''=new.id::text and not r.archived) then raise exception ''Invoice items required'' using errcode=''23514'';end if;
 end if;
 if new.resource=''stock_movements'' then
  if new.data->>''direction'' not in(''ulaz'',''izlaz'') or coalesce((new.data->>''quantity'')::numeric,0)<=0 or (new.data->>''quantity'')::numeric<>trunc((new.data->>''quantity'')::numeric) then raise exception ''Invalid stock movement'' using errcode=''23514'';end if;
  if not exists(select 1 from adminpoint.business_records r where r.project_id=new.project_id and r.resource=''locations'' and r.id=(new.data->>''location_id'')::uuid and not r.archived) or not exists(select 1 from adminpoint.business_records r where r.project_id=new.project_id and r.resource=''services'' and r.id=(new.data->>''service_id'')::uuid and not r.archived) then raise exception ''Stock reference unavailable'' using errcode=''23503'';end if;
  select coalesce(sum(case when data->>''direction''=''ulaz'' then (data->>''quantity'')::numeric else -(data->>''quantity'')::numeric end),0) into stock from adminpoint.business_records where project_id=new.project_id and resource=''stock_movements'' and data->>''service_id''=new.data->>''service_id'' and data->>''location_id''=new.data->>''location_id'' and not archived;
  if new.data->>''direction''=''izlaz'' and stock<(new.data->>''quantity'')::numeric then raise exception ''Insufficient stock'' using errcode=''23514'';end if;
 end if;
 new.updated_at=clock_timestamp();return new;
end $$;

create or replace function adminpoint.audit_business_record() returns trigger language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
begin
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(new.organization_id,new.project_id,adminpoint.actor(),''business.''||new.module_code||''.''||new.resource||''.''||case when tg_op=''INSERT'' then ''created'' when new.archived then ''archived'' when old.archived then ''restored'' else ''updated'' end);
 return new;
end $$;
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0018_archive_restore.sql','d633aae975765f137839acf7e1c53505729ba599c886f7a7b8329cf3d300395c');
 end if;
end $ap360_migration$;

-- 0019_cross_provider_references.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0019_cross_provider_references.sql';
 if found then
  if previous_checksum <> '6da3ee2373873dcf5ed0bbc0b1179c5b31b6597926d7065a78a4c56b5126501d' then
   raise exception 'Checksum migracije se razlikuje: 0019_cross_provider_references.sql';
  end if;
 else
  execute '-- Typed resource metadata and cross-provider identity references. No source business rows are copied.
create table adminpoint.business_resource_contracts(resource text primary key,module_code text not null references adminpoint.modules,unique(resource,module_code));
create table adminpoint.business_reference_contracts(child_resource text not null references adminpoint.business_resource_contracts,field text not null,parent_resource text not null references adminpoint.business_resource_contracts,primary key(child_resource,field));
alter table adminpoint.business_resource_contracts enable row level security;
alter table adminpoint.business_reference_contracts enable row level security;
grant select on adminpoint.business_resource_contracts,adminpoint.business_reference_contracts to adminpoint_user;
create policy metadata on adminpoint.business_resource_contracts for select to adminpoint_user using(true);
create policy metadata on adminpoint.business_reference_contracts for select to adminpoint_user using(true);
insert into adminpoint.business_resource_contracts(resource,module_code) values
(''contacts'',''clients''),
(''opportunities'',''clients''),
(''activities'',''clients''),
(''mail_drafts'',''email''),
(''mail_templates'',''email''),
(''registry_entries'',''registry''),
(''contracts'',''contracts''),
(''transactions'',''finance''),
(''invoices'',''invoices''),
(''invoice_lines'',''invoices''),
(''accounts'',''accounting''),
(''journals'',''accounting''),
(''journal_lines'',''accounting''),
(''services'',''catalog''),
(''categories'',''catalog''),
(''variants'',''catalog''),
(''orders'',''orders''),
(''order_items'',''orders''),
(''order_history'',''orders''),
(''suppliers'',''procurement''),
(''purchase_orders'',''procurement''),
(''locations'',''inventory''),
(''stock_movements'',''inventory''),
(''boms'',''manufacturing''),
(''bom_lines'',''manufacturing''),
(''work_orders'',''manufacturing''),
(''assets'',''assets''),
(''asset_services'',''assets''),
(''departments'',''hr''),
(''employees'',''hr''),
(''leave_requests'',''hr''),
(''time_entries'',''hr''),
(''business_projects'',''projects''),
(''tasks'',''tasks''),
(''events'',''calendar''),
(''messages'',''communications''),
(''tickets'',''support''),
(''contact_requests'',''support''),
(''articles'',''knowledge''),
(''client_requests'',''customer_portal''),
(''employee_requests'',''employee_portal''),
(''automation_rules'',''automation''),
(''field_definitions'',''custom_fields''),
(''coupons'',''promotions''),
(''promotion_campaigns'',''promotions''),
(''promotion_deliveries'',''promotions''),
(''processing_settings'',''payments''),
(''payment_methods'',''payments''),
(''payments'',''payments''),
(''refunds'',''payments''),
(''quotes'',''invoices''),
(''pages'',''content''),
(''portfolio'',''content''),
(''newsletter_templates'',''newsletter''),
(''subscribers'',''newsletter''),
(''campaigns'',''newsletter''),
(''seo_pages'',''seo''),
(''seo_redirects'',''seo''),
(''brand_assets'',''branding''),
(''seo_articles'',''seo''),
(''seo_reviews'',''seo''),
(''site_settings'',''settings''),
(''business_settings'',''settings''),
(''source_users'',''access''),
(''order_files'',''orders''),
(''ticket_replies'',''support''),
(''project_contacts'',''access''),
(''project_preferences'',''settings'');
insert into adminpoint.business_reference_contracts(child_resource,field,parent_resource) values
(''opportunities'',''client_id'',''contacts''),
(''activities'',''client_id'',''contacts''),
(''registry_entries'',''client_id'',''contacts''),
(''contracts'',''client_id'',''contacts''),
(''transactions'',''client_id'',''contacts''),
(''invoices'',''client_id'',''contacts''),
(''invoice_lines'',''invoice_id'',''invoices''),
(''journal_lines'',''journal_id'',''journals''),
(''journal_lines'',''account_id'',''accounts''),
(''variants'',''service_id'',''services''),
(''orders'',''client_id'',''contacts''),
(''order_items'',''order_id'',''orders''),
(''order_history'',''order_id'',''orders''),
(''purchase_orders'',''supplier_id'',''suppliers''),
(''stock_movements'',''service_id'',''services''),
(''stock_movements'',''location_id'',''locations''),
(''boms'',''service_id'',''services''),
(''bom_lines'',''bom_id'',''boms''),
(''bom_lines'',''service_id'',''services''),
(''work_orders'',''bom_id'',''boms''),
(''work_orders'',''location_id'',''locations''),
(''asset_services'',''asset_id'',''assets''),
(''employees'',''department_id'',''departments''),
(''leave_requests'',''employee_id'',''employees''),
(''time_entries'',''employee_id'',''employees''),
(''time_entries'',''task_id'',''tasks''),
(''business_projects'',''client_id'',''contacts''),
(''tasks'',''business_project_id'',''business_projects''),
(''client_requests'',''client_id'',''contacts''),
(''employee_requests'',''employee_id'',''employees''),
(''ticket_replies'',''ticket_id'',''tickets'');
alter table adminpoint.business_records add constraint typed_business_resource foreign key(resource,module_code) references adminpoint.business_resource_contracts(resource,module_code);
create table adminpoint.business_external_references(
 organization_id uuid not null,project_id uuid not null,resource text not null,module_code text not null,external_id uuid not null,provider text not null check(provider=''formapoint''),verified_at timestamptz not null default clock_timestamp(),
 primary key(project_id,resource,external_id),foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id),foreign key(resource,module_code) references adminpoint.business_resource_contracts(resource,module_code)
);
alter table adminpoint.business_external_references enable row level security;
grant select,insert,update on adminpoint.business_external_references to adminpoint_user;
create policy scoped_reference on adminpoint.business_external_references for all to adminpoint_user using(adminpoint.source_connection_readable(project_id) and adminpoint.business_allowed(organization_id,project_id,module_code)) with check(adminpoint.source_connection_readable(project_id) and adminpoint.business_allowed(organization_id,project_id,module_code));
create function adminpoint.business_reference_exists(project uuid,kind text,record uuid) returns boolean language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select exists(select 1 from adminpoint.business_records r where r.project_id=project and r.resource=kind and r.id=record and not r.archived and adminpoint.business_allowed(r.organization_id,r.project_id,r.module_code))
 or exists(select 1 from adminpoint.business_external_references r join adminpoint.business_providers b on b.project_id=r.project_id and b.module_code=r.module_code and b.provider=r.provider where r.project_id=project and r.resource=kind and r.external_id=record and adminpoint.source_data_allowed(project) and adminpoint.business_allowed(r.organization_id,r.project_id,r.module_code))
$$;
create function adminpoint.business_reference_in_use(project uuid,kind text,record uuid) returns boolean language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select exists(select 1 from adminpoint.business_resource_contracts c join adminpoint.projects p on p.id=project where c.resource=kind and adminpoint.business_allowed(p.organization_id,p.id,c.module_code)) and exists(select 1 from adminpoint.business_records child join adminpoint.business_reference_contracts link on link.child_resource=child.resource and link.parent_resource=kind where child.project_id=project and not child.archived and child.data->>link.field=record::text)
$$;
revoke all on function adminpoint.business_reference_exists(uuid,text,uuid),adminpoint.business_reference_in_use(uuid,text,uuid) from public;
grant execute on function adminpoint.business_reference_exists(uuid,text,uuid),adminpoint.business_reference_in_use(uuid,text,uuid) to adminpoint_user;
create function adminpoint.guard_business_archive_links() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
begin
 if new.archived and not old.archived and adminpoint.business_reference_in_use(new.project_id,new.resource,new.id) then raise exception ''Record still referenced'' using errcode=''23514'';end if;
 return new;
end $$;
create trigger business_archive_links before update on adminpoint.business_records for each row execute function adminpoint.guard_business_archive_links();

create or replace function adminpoint.guard_business_record() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
declare parent adminpoint.business_records;ledger record;parent_key text;parent_resource text;stock numeric;
begin
 perform pg_advisory_xact_lock(hashtextextended(''adminova.business:''||new.project_id::text,0));
 if tg_op=''UPDATE'' then
  if (new.id,new.organization_id,new.project_id,new.module_code,new.resource,new.created_by,new.created_at) is distinct from (old.id,old.organization_id,old.project_id,old.module_code,old.resource,old.created_by,old.created_at) then raise exception ''Record identity immutable'' using errcode=''23514'';end if;
  if old.resource in(''invoices'',''journals'') and old.data->>''status'' in(''izdan'',''plaćen'',''storniran'',''proknjiženo'') then raise exception ''Posted document immutable'' using errcode=''23514'';end if;
  if old.resource=''stock_movements'' then raise exception ''Stock movement immutable'' using errcode=''23514'';end if;
  if old.archived and (new.archived or new.data is distinct from old.data) then raise exception ''Archived record immutable'' using errcode=''23514'';end if;
  new.revision=old.revision+1;
 else
  new.created_by=adminpoint.actor();new.revision=1;new.created_at=clock_timestamp();
 end if;
 if new.resource in(''journal_lines'',''invoice_lines'') then
  parent_key=case when new.resource=''journal_lines'' then ''journal_id'' else ''invoice_id'' end;
  parent_resource=case when new.resource=''journal_lines'' then ''journals'' else ''invoices'' end;
  if tg_op=''UPDATE'' then
   select * into parent from adminpoint.business_records p where p.project_id=old.project_id and p.resource=parent_resource and p.id=(old.data->>parent_key)::uuid;
   if parent.data->>''status'' in(''izdan'',''plaćen'',''storniran'',''proknjiženo'') then raise exception ''Posted lines immutable'' using errcode=''23514'';end if;
  end if;
  select * into parent from adminpoint.business_records p where p.project_id=new.project_id and p.resource=parent_resource and p.id=(new.data->>parent_key)::uuid and not p.archived;
  if not found then raise exception ''Parent unavailable'' using errcode=''23503'';end if;
  if parent.data->>''status'' in(''izdan'',''plaćen'',''storniran'',''proknjiženo'') then raise exception ''Posted lines immutable'' using errcode=''23514'';end if;
 end if;
 if new.resource=''journals'' and new.data->>''status''=''proknjiženo'' then
  if tg_op=''INSERT'' then raise exception ''Draft required'' using errcode=''23514'';end if;
  select count(*) as count,coalesce(sum((data->>''debit_cents'')::numeric),0) as debit,coalesce(sum((data->>''credit_cents'')::numeric),0) as credit into ledger from adminpoint.business_records where project_id=new.project_id and resource=''journal_lines'' and data->>''journal_id''=new.id::text and not archived;
  if ledger.count<2 or ledger.debit<=0 or ledger.debit<>ledger.credit then raise exception ''Unbalanced journal'' using errcode=''23514'';end if;
 end if;
 if new.resource=''invoices'' and new.data->>''status'' in(''izdan'',''plaćen'',''storniran'') then
  if tg_op=''INSERT'' or not exists(select 1 from adminpoint.business_records r where r.project_id=new.project_id and r.resource=''invoice_lines'' and r.data->>''invoice_id''=new.id::text and not r.archived) then raise exception ''Invoice items required'' using errcode=''23514'';end if;
 end if;
 if new.resource=''stock_movements'' then
  if new.data->>''direction'' not in(''ulaz'',''izlaz'') or coalesce((new.data->>''quantity'')::numeric,0)<=0 or (new.data->>''quantity'')::numeric<>trunc((new.data->>''quantity'')::numeric) then raise exception ''Invalid stock movement'' using errcode=''23514'';end if;
  if not adminpoint.business_reference_exists(new.project_id,''locations'',(new.data->>''location_id'')::uuid) or not adminpoint.business_reference_exists(new.project_id,''services'',(new.data->>''service_id'')::uuid) then raise exception ''Stock reference unavailable'' using errcode=''23503'';end if;
  select coalesce(sum(case when data->>''direction''=''ulaz'' then (data->>''quantity'')::numeric else -(data->>''quantity'')::numeric end),0) into stock from adminpoint.business_records where project_id=new.project_id and resource=''stock_movements'' and data->>''service_id''=new.data->>''service_id'' and data->>''location_id''=new.data->>''location_id'' and not archived;
  if new.data->>''direction''=''izlaz'' and stock<(new.data->>''quantity'')::numeric then raise exception ''Insufficient stock'' using errcode=''23514'';end if;
 end if;
 new.updated_at=clock_timestamp();return new;
end $$;

';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0019_cross_provider_references.sql','6da3ee2373873dcf5ed0bbc0b1179c5b31b6597926d7065a78a4c56b5126501d');
 end if;
end $ap360_migration$;

-- 0020_requested_native_activation.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0020_requested_native_activation.sql';
 if found then
  if previous_checksum <> '27e691cc3c9aebadade5341d77c3a4f64c27e03fa49670516b8809b519b03c0c' then
   raise exception 'Checksum migracije se razlikuje: 0020_requested_native_activation.sql';
  end if;
 else
  execute '-- User explicitly requested every business module now for the existing FormaPoint project.
-- Other projects retain their own activation choices. Source bindings are unchanged:
-- modules without a FormaPoint binding use independent native project records.
insert into adminpoint.enabled_modules(organization_id,project_id,module_code,enabled)
select p.organization_id,p.id,m.code,true
from adminpoint.projects p cross join adminpoint.modules m
where p.id=''cba6b7cd-5090-4576-9f4e-0400c388c6da'' and p.mode=''adapter''
 and m.status=''available''
on conflict(project_id,module_code) do update set enabled=true;
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0020_requested_native_activation.sql','27e691cc3c9aebadade5341d77c3a4f64c27e03fa49670516b8809b519b03c0c');
 end if;
end $ap360_migration$;

-- 0021_catalog_and_campaign_details.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0021_catalog_and_campaign_details.sql';
 if found then
  if previous_checksum <> '8e07d8f3a62ac65aa1d27f805fa5433b0f2d1aff96eda56f85aa4153e13d08be' then
   raise exception 'Checksum migracije se razlikuje: 0021_catalog_and_campaign_details.sql';
  end if;
 else
  execute '-- Typed native/source contracts for catalog options, prices and campaign delivery.
insert into adminpoint.business_resource_contracts(resource,module_code) values
 (''service_options'',''catalog''),(''service_option_values'',''catalog''),(''price_schedules'',''catalog''),(''price_history'',''catalog''),(''newsletter_deliveries'',''newsletter''),(''birthday_settings'',''promotions'');
insert into adminpoint.business_reference_contracts(child_resource,field,parent_resource) values
 (''service_options'',''service_id'',''services''),(''service_option_values'',''option_id'',''service_options''),(''price_schedules'',''service_id'',''services''),(''price_history'',''service_id'',''services''),(''newsletter_deliveries'',''campaign_id'',''campaigns''),(''newsletter_deliveries'',''subscriber_id'',''subscribers'');
-- A native catalog price change also leaves an immutable, scoped price history.
create function adminpoint.log_native_price_change() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
begin
 if new.resource=''services'' and not new.archived and old.data->>''price_cents'' is not null and new.data->>''price_cents'' is not null and old.data->>''price_cents'' is distinct from new.data->>''price_cents'' then
  insert into adminpoint.business_records(organization_id,project_id,module_code,resource,data,created_by)
  values(new.organization_id,new.project_id,''catalog'',''price_history'',jsonb_build_object(''service_id'',new.id,''old_cents'',(old.data->>''price_cents'')::bigint,''new_cents'',(new.data->>''price_cents'')::bigint,''created_at'',clock_timestamp()),adminpoint.actor());
 end if;
 return new;
end $$;
create trigger native_price_history after update on adminpoint.business_records for each row execute function adminpoint.log_native_price_change();
create function adminpoint.guard_native_price_history() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
begin
 if old.resource=''price_history'' then raise exception ''Price history immutable'' using errcode=''23514'';end if;
 return new;
end $$;
create trigger native_price_history_guard before update on adminpoint.business_records for each row execute function adminpoint.guard_native_price_history();
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0021_catalog_and_campaign_details.sql','8e07d8f3a62ac65aa1d27f805fa5433b0f2d1aff96eda56f85aa4153e13d08be');
 end if;
end $ap360_migration$;

-- 0022_linked_order_context.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0022_linked_order_context.sql';
 if found then
  if previous_checksum <> '0daa5ffe8ad9ed8852dbc940ad5d8b5a33d0d55d7929bcef0659ab1b78b1c2a9' then
   raise exception 'Checksum migracije se razlikuje: 0022_linked_order_context.sql';
  end if;
 else
  execute '-- Native relationships used to assemble the project order workspace.
insert into adminpoint.business_resource_contracts(resource,module_code) values
 (''quote_items'',''invoices''),(''payment_installments'',''payments''),(''invoice_metadata'',''invoices'');
insert into adminpoint.business_reference_contracts(child_resource,field,parent_resource) values
 (''services'',''category_id'',''categories''),(''messages'',''order_id'',''orders''),(''quotes'',''order_id'',''orders''),(''payments'',''order_id'',''orders''),(''refunds'',''payment_id'',''payments''),(''order_files'',''order_id'',''orders''),(''quote_items'',''quote_id'',''quotes''),(''payment_installments'',''order_id'',''orders''),(''invoice_metadata'',''order_id'',''orders'');
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0022_linked_order_context.sql','0daa5ffe8ad9ed8852dbc940ad5d8b5a33d0d55d7929bcef0659ab1b78b1c2a9');
 end if;
end $ap360_migration$;

-- 0023_native_notification_center.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0023_native_notification_center.sql';
 if found then
  if previous_checksum <> 'ffb789ec4f43d151340e74ead0d938354ba5da8aed2979cbdbcd2731753bc224' then
   raise exception 'Checksum migracije se razlikuje: 0023_native_notification_center.sql';
  end if;
 else
  execute '-- A business alert can be read only while its underlying record is still accessible.
drop policy own_alert on adminpoint.business_alerts;
create policy own_alert on adminpoint.business_alerts for select to adminpoint_user using(
 recipient_id=adminpoint.actor() and adminpoint.allowed(organization_id,project_id,''project.read'')
 and exists(select 1 from adminpoint.business_records r where r.project_id=business_alerts.project_id and r.id=record_id and not r.archived)
);
grant update(read_at) on adminpoint.business_alerts to adminpoint_user;
create policy mark_own_alert on adminpoint.business_alerts for update to adminpoint_user using(
 recipient_id=adminpoint.actor() and adminpoint.allowed(organization_id,project_id,''project.read'')
 and exists(select 1 from adminpoint.business_records r where r.project_id=business_alerts.project_id and r.id=record_id and not r.archived)
) with check(recipient_id=adminpoint.actor() and adminpoint.allowed(organization_id,project_id,''project.read''));
grant update(read_at) on adminpoint.notifications to adminpoint_user;
create policy mark_own_notification on adminpoint.notifications for update to adminpoint_user using(
 recipient_id=adminpoint.actor() and adminpoint.allowed(organization_id,project_id,''project.read'')
) with check(recipient_id=adminpoint.actor() and adminpoint.allowed(organization_id,project_id,''project.read''));
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0023_native_notification_center.sql','ffb789ec4f43d151340e74ead0d938354ba5da8aed2979cbdbcd2731753bc224');
 end if;
end $ap360_migration$;

-- 0024_brand_identity_contract.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0024_brand_identity_contract.sql';
 if found then
  if previous_checksum <> '9f6d5b8fc97faa39201b434c88e51a72b86a508cf5be06839a546daeac4176db' then
   raise exception 'Checksum migracije se razlikuje: 0024_brand_identity_contract.sql';
  end if;
 else
  execute '-- A read-only native contract for the connected brand''s public display name.
-- Source table settings remain owned by their settings module; the BFF permits
-- branding only the fixed id/platform_name read projection, never a settings write.
insert into adminpoint.business_resource_contracts(resource,module_code) values(''brand_identity'',''branding'');
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0024_brand_identity_contract.sql','9f6d5b8fc97faa39201b434c88e51a72b86a508cf5be06839a546daeac4176db');
 end if;
end $ap360_migration$;

-- 0025_administration_scopes.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0025_administration_scopes.sql';
 if found then
  if previous_checksum <> '845e9570d9c4b612e13013123ad625e263902b602963c6ae806221d5496d8f20' then
   raise exception 'Checksum migracije se razlikuje: 0025_administration_scopes.sql';
  end if;
 else
  execute '-- Elevated assignments are operator-managed, separate from project roles.
create table adminpoint.administrators(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references adminpoint.profiles,
 organization_id uuid references adminpoint.organizations,
 active boolean not null default true,
 created_at timestamptz not null default now()
);
create unique index system_administrator on adminpoint.administrators(user_id) where organization_id is null;
create unique index organization_administrator on adminpoint.administrators(user_id,organization_id) where organization_id is not null;
alter table adminpoint.administrators enable row level security;
revoke all on adminpoint.administrators from public,adminpoint_user;
grant select on adminpoint.administrators to adminpoint_user;
create policy own_administration on adminpoint.administrators for select to adminpoint_user using(user_id=adminpoint.actor() and active and exists(select 1 from adminpoint.profiles p where p.id=user_id and not p.blocked));

create or replace function adminpoint.allowed(org uuid,project uuid,perm text) returns boolean language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select exists(select 1 from adminpoint.profiles u join adminpoint.projects p on p.id=project and p.organization_id=org
 where u.id=adminpoint.actor() and not u.blocked and p.status=''active''
 and exists(select 1 from adminpoint.permissions where code=perm)
 and (exists(select 1 from adminpoint.administrators a where a.user_id=u.id and a.active and (a.organization_id is null or a.organization_id=org))
 or exists(select 1 from adminpoint.memberships m join adminpoint.role_permissions rp on rp.role_id=m.role_id and rp.organization_id=m.organization_id and rp.project_id=m.project_id
 where m.user_id=u.id and m.active and m.organization_id=org and m.project_id=project and rp.permission=perm)))
$$;
revoke all on function adminpoint.allowed(uuid,uuid,text) from public;
grant execute on function adminpoint.allowed(uuid,uuid,text) to adminpoint_user;
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0025_administration_scopes.sql','845e9570d9c4b612e13013123ad625e263902b602963c6ae806221d5496d8f20');
 end if;
end $ap360_migration$;

-- 0026_system_project_management.sql
do $ap360_migration$
declare previous_checksum text;
begin
 select checksum into previous_checksum from adminpoint_meta.schema_migrations where version='0026_system_project_management.sql';
 if found then
  if previous_checksum <> 'c2cfae59b8b51efb90474bf2701d5077f58872575407ac01b18501400eff1832' then
   raise exception 'Checksum migracije se razlikuje: 0026_system_project_management.sql';
  end if;
 else
  execute '-- Central project management; no direct project-table write privileges are granted.
alter table adminpoint.projects add column management_revision integer not null default 1 check(management_revision>0);
alter table adminpoint.projects add column deleted_at timestamptz;
create function adminpoint.is_system_administrator() returns boolean language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select exists(select 1 from adminpoint.administrators a join adminpoint.profiles p on p.id=a.user_id where a.user_id=adminpoint.actor() and a.organization_id is null and a.active and not p.blocked)
$$;
create function adminpoint.system_project_snapshot() returns jsonb language plpgsql stable security definer set search_path=pg_catalog,adminpoint as $$
begin
 if not adminpoint.is_system_administrator() then raise exception ''System administration denied'' using errcode=''42501'';end if;
 return jsonb_build_object(
 ''organizations'',(select coalesce(jsonb_agg(jsonb_build_object(''id'',o.id,''name'',o.name) order by o.name,o.id),''[]'') from adminpoint.organizations o),
 ''projects'',(select coalesce(jsonb_agg(jsonb_build_object(''id'',p.id,''organization_id'',p.organization_id,''name'',p.name,''description'',p.description,''currency'',p.currency,''language'',p.language,''timezone'',p.timezone,''mode'',p.mode,''status'',p.status,''revision'',p.management_revision,''deleted_at'',p.deleted_at,
 ''administrators'',(select coalesce(jsonb_agg(jsonb_build_object(''id'',m.user_id,''email'',u.email,''display_name'',f.display_name) order by f.display_name),''[]'') from adminpoint.memberships m join adminpoint.profiles f on f.id=m.user_id left join auth.users u on u.id=m.user_id where m.project_id=p.id and m.active and not f.blocked and exists(select 1 from adminpoint.role_permissions rp where rp.role_id=m.role_id and rp.permission=''project.manage''))
 ) order by p.name,p.id),''[]'') from adminpoint.projects p));
end $$;
create function adminpoint.system_save_project(item uuid,expected integer,org uuid,org_name text,title text,detail text,money text,locale text,zone text,administrator_email text) returns uuid language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare saved_project uuid:=item; saved_organization uuid:=org; current_project adminpoint.projects%rowtype; assigned_user uuid; assigned_role uuid; matches integer;
begin
 if not adminpoint.is_system_administrator() then raise exception ''System administration denied'' using errcode=''42501'';end if;
 if title is null or length(trim(title)) not between 1 and 200 or detail is null or length(detail)>4000 or money is null or money!~''^[A-Z]{3}$'' or locale is null or locale!~''^[a-z]{2}(-[A-Z]{2})?$'' or zone is null or not exists(select 1 from pg_timezone_names where name=zone) then raise exception ''Invalid project fields'' using errcode=''22023'';end if;
 if saved_project is null then
  if expected<>0 then raise exception ''Project changed'' using errcode=''40001'';end if;
  if saved_organization is null then
   if org_name is null or length(trim(org_name)) not between 1 and 200 then raise exception ''Organization required'' using errcode=''22023'';end if;
   insert into adminpoint.organizations(name) values(trim(org_name)) returning id into saved_organization;
  elsif org_name is not null or not exists(select 1 from adminpoint.organizations where id=saved_organization) then raise exception ''Organization unavailable'' using errcode=''22023'';end if;
  insert into adminpoint.projects(organization_id,name,description,currency,language,timezone) values(saved_organization,trim(title),detail,money,locale,zone) returning id into saved_project;
  insert into adminpoint.enabled_modules(organization_id,project_id,module_code,enabled) select saved_organization,saved_project,code,true from adminpoint.modules where code in(''dashboard'',''access'',''settings'');
 else
  select * into current_project from adminpoint.projects where id=saved_project for update;
  if not found or current_project.deleted_at is not null then raise exception ''Project unavailable'' using errcode=''P0002'';end if;
  if expected is null or current_project.management_revision<>expected then raise exception ''Project changed'' using errcode=''40001'';end if;
  if org is distinct from current_project.organization_id or org_name is not null then raise exception ''Organization cannot be moved'' using errcode=''22023'';end if;
  update adminpoint.projects set name=trim(title),description=detail,currency=money,language=locale,timezone=zone,management_revision=management_revision+1 where id=saved_project;
 end if;
 if administrator_email is not null and length(trim(administrator_email))>0 then
  if lower(trim(administrator_email))=''info@formapoint.online'' then raise exception ''Mailbox cannot administer'' using errcode=''22023'';end if;
  select count(*),min(id::text)::uuid into matches,assigned_user from auth.users where lower(email)=lower(trim(administrator_email)) and email_confirmed_at is not null;
  if matches<>1 then raise exception ''Confirmed Auth account required'' using errcode=''22023'';end if;
  if exists(select 1 from adminpoint.profiles where id=assigned_user and blocked) then raise exception ''Account blocked'' using errcode=''22023'';end if;
  insert into adminpoint.profiles(id,display_name) values(assigned_user,''Administrator projekta'') on conflict(id) do nothing;
  perform pg_advisory_xact_lock(hashtextextended(''adminova.access:''||saved_project::text,0));
  insert into adminpoint.roles(organization_id,project_id,name) values(saved_organization,saved_project,''Administrator projekta'') on conflict(project_id,name) do update set name=excluded.name returning id into assigned_role;
  insert into adminpoint.role_permissions(organization_id,project_id,role_id,permission) select saved_organization,saved_project,assigned_role,code from adminpoint.permissions on conflict do nothing;
  insert into adminpoint.memberships(organization_id,project_id,user_id,role_id,active) values(saved_organization,saved_project,assigned_user,assigned_role,true) on conflict(project_id,user_id) do update set role_id=excluded.role_id,active=true;
  insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(saved_organization,saved_project,adminpoint.actor(),''system.project.administrator.assigned'');
 end if;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(saved_organization,saved_project,adminpoint.actor(),case when item is null then ''system.project.created'' else ''system.project.updated'' end);
 return saved_project;
end $$;
create function adminpoint.system_project_lifecycle(item uuid,expected integer,operation text,confirmation text) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare target adminpoint.projects%rowtype;
begin
 if not adminpoint.is_system_administrator() then raise exception ''System administration denied'' using errcode=''42501'';end if;
 select * into target from adminpoint.projects where id=item for update;
 if not found then raise exception ''Project unavailable'' using errcode=''P0002'';end if;
 if expected is null or target.management_revision<>expected then raise exception ''Project changed'' using errcode=''40001'';end if;
 if operation=''delete'' and target.deleted_at is null then
  if confirmation is distinct from target.name then raise exception ''Project name confirmation required'' using errcode=''22023'';end if;
  update adminpoint.projects set status=''archived'',deleted_at=clock_timestamp(),management_revision=management_revision+1 where id=item;
  update adminpoint.project_connections set enabled=false where project_id=item and enabled;
 elsif operation=''restore'' and target.deleted_at is not null then
  update adminpoint.projects set status=''active'',deleted_at=null,management_revision=management_revision+1 where id=item;
 else raise exception ''Invalid lifecycle operation'' using errcode=''22023'';end if;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(target.organization_id,item,adminpoint.actor(),''system.project.''||operation);
end $$;
revoke all on function adminpoint.is_system_administrator(),adminpoint.system_project_snapshot(),adminpoint.system_save_project(uuid,integer,uuid,text,text,text,text,text,text,text),adminpoint.system_project_lifecycle(uuid,integer,text,text) from public;
grant execute on function adminpoint.is_system_administrator(),adminpoint.system_project_snapshot(),adminpoint.system_save_project(uuid,integer,uuid,text,text,text,text,text,text,text),adminpoint.system_project_lifecycle(uuid,integer,text,text) to adminpoint_user;
';
  insert into adminpoint_meta.schema_migrations(version,checksum) values('0026_system_project_management.sql','c2cfae59b8b51efb90474bf2701d5077f58872575407ac01b18501400eff1832');
 end if;
end $ap360_migration$;

-- Explicitly map the already configured FormaPoint project to native modules, never all projects.
insert into adminpoint.business_providers(organization_id,project_id,module_code,provider)
select p.organization_id,p.id,m.code,'formapoint' from adminpoint.projects p join adminpoint.integrations i on i.project_id=p.id and i.organization_id=p.organization_id and i.adapter='formapoint' and i.enabled cross join adminpoint.modules m
where p.id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and p.mode='adapter' and i.configuration->>'access_mode'='administration'
and m.code in('dashboard','clients','catalog','orders','invoices','payments','communications','support','promotions','content','newsletter','seo','branding','settings','access','audit','analytics')
on conflict(project_id,module_code) do nothing;

insert into adminpoint.enabled_modules(organization_id,project_id,module_code,enabled) select organization_id,project_id,module_code,true from adminpoint.business_providers where project_id='cba6b7cd-5090-4576-9f4e-0400c388c6da' on conflict(project_id,module_code) do update set enabled=true;


-- Bring the already mapped FormaPoint project to a valid dependency closure.
-- Does not enable arbitrary modules in other organizations.
with recursive dependencies(code) as (
 select module_code from adminpoint.enabled_modules where project_id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and enabled
 union
 select unnest(m.dependencies) from dependencies d join adminpoint.modules m on m.code=d.code
)
insert into adminpoint.enabled_modules(organization_id,project_id,module_code,enabled)
select p.organization_id,p.id,d.code,true from adminpoint.projects p cross join dependencies d join adminpoint.modules m on m.code=d.code and m.status='available'
where p.id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and p.mode='adapter'
on conflict(project_id,module_code) do update set enabled=true;

-- User explicitly requested every business module now for the existing FormaPoint project.
-- Other projects retain their own activation choices. Source bindings are unchanged:
-- modules without a FormaPoint binding use independent native project records.
insert into adminpoint.enabled_modules(organization_id,project_id,module_code,enabled)
select p.organization_id,p.id,m.code,true
from adminpoint.projects p cross join adminpoint.modules m
where p.id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and p.mode='adapter'
 and m.status='available'
on conflict(project_id,module_code) do update set enabled=true;

commit;
-- Expected: one row per numbered migration.
select version, applied_at from adminpoint_meta.schema_migrations order by version;
