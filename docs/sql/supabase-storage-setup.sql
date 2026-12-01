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


-- Supabase only; run AFTER the numbered core migrations in a development project.
-- Requires the real Supabase auth and storage schemas. Never creates replacement schemas.

select pg_advisory_xact_lock(360001);
do $guard$ begin
 if to_regclass('storage.objects') is null or to_regprocedure('auth.uid()') is null or to_regprocedure('auth.jwt()') is null or to_regclass('auth.mfa_factors') is null then
  raise exception 'Potreban je Supabase Auth/Storage.';
 end if;
 if not exists(select 1 from pg_class where oid='storage.objects'::regclass and relrowsecurity) then
  raise exception 'Storage RLS mora biti ukljucen.';
 end if;
 if not exists(select 1 from adminpoint_meta.schema_migrations where version='0005_auth_sessions.sql') then
  raise exception 'Najprije primijenite temeljne migracije do 0005.';
 end if;
 if exists(select 1 from storage.buckets where id='adminpoint-documents' and public) then
  raise exception 'Postojeci spremnik je javan; potrebna je zasebna provjera prije promjene.';
 end if;
end $guard$;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('adminpoint-documents','adminpoint-documents',false,2097152,array['text/plain','text/csv','application/pdf','image/png','image/jpeg'])
 on conflict(id) do update set file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create or replace function adminpoint.storage_allowed(object_name text, required_permission text)
 returns boolean language sql stable security definer set search_path=pg_catalog,adminpoint as $body$
 select required_permission in ('documents.read','documents.write') and exists(
  select 1 from adminpoint.documents d
  join adminpoint.projects p on p.id=d.project_id and p.organization_id=d.organization_id
  join adminpoint.memberships m on m.project_id=p.id and m.organization_id=p.organization_id
  join adminpoint.profiles u on u.id=m.user_id
  join adminpoint.role_permissions rp on rp.role_id=m.role_id and rp.project_id=p.id and rp.organization_id=p.organization_id
  join adminpoint.enabled_modules e on e.project_id=p.id and e.organization_id=p.organization_id and e.module_code='documents'
  where m.user_id=auth.uid() and m.active and not u.blocked and p.status='active' and e.enabled
  -- Gateway verifies JWT signature/expiry; these claims must come from that JWT.
  and case when auth.jwt()->>'iat' ~ '^[0-9]{1,11}$'
   then to_timestamp((auth.jwt()->>'iat')::double precision)>=u.sessions_revoked_before else false end
  and coalesce(auth.jwt()->>'session_id','')<>''
  and not exists(select 1 from adminpoint.auth_sessions sess
   where sess.id::text=auth.jwt()->>'session_id' and sess.user_id=u.id and sess.revoked_at is not null)
  and (auth.jwt()->>'aal'='aal2' or not exists(
   select 1 from auth.mfa_factors factor where factor.user_id=u.id and factor.status='verified'))
  and rp.permission=required_permission
  and object_name=d.organization_id::text || '/' || d.project_id::text || '/' || d.storage_key::text
  and (required_permission='documents.read'
    or (required_permission='documents.write' and d.upload_state='pending'))
 );
$body$;
revoke all on function adminpoint.storage_allowed(text,text) from public;
grant usage on schema adminpoint to authenticated, anon;
grant execute on function adminpoint.storage_allowed(text,text) to authenticated, anon;
-- Restrictive guards also constrain any other permissive policies on storage.objects.
-- Do not grant UPDATE: objects are immutable, replacement requires a new storage key.
do $policies$ begin
 if not exists(select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='adminpoint_private_guard') then
  create policy adminpoint_private_guard on storage.objects as restrictive for all to public
  using(bucket_id<>'adminpoint-documents' or (current_user='authenticated' and adminpoint.storage_allowed(name,'documents.read')))
  with check(bucket_id<>'adminpoint-documents' or (current_user='authenticated' and adminpoint.storage_allowed(name,'documents.write')));
  create policy adminpoint_private_read on storage.objects for select to authenticated
   using(bucket_id='adminpoint-documents' and adminpoint.storage_allowed(name,'documents.read'));
  create policy adminpoint_private_insert on storage.objects for insert to authenticated
   with check(bucket_id='adminpoint-documents' and adminpoint.storage_allowed(name,'documents.write'));
  create policy adminpoint_no_update on storage.objects as restrictive for update to public
   using(bucket_id<>'adminpoint-documents') with check(bucket_id<>'adminpoint-documents');
  create policy adminpoint_no_delete on storage.objects as restrictive for delete to public
   using(bucket_id<>'adminpoint-documents');
 end if;
end $policies$;
commit;
select id,public,file_size_limit from storage.buckets where id='adminpoint-documents';

select version from adminpoint_meta.schema_migrations order by version;
