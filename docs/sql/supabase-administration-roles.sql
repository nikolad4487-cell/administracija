-- AdmiNova: administratorske uloge. Pokrenite CIJELU skriptu u AdmiNova SQL Editoru.
-- Preduvjet: migracije 0001–0024 i oba potvrđena administratorska Auth računa.
begin;
select pg_advisory_xact_lock(360001);
do $migration$
declare prior text;
begin
 if not exists(select 1 from adminpoint_meta.schema_migrations where version='0024_brand_identity_contract.sql') then raise exception 'Najprije primijenite prethodnu AdmiNova nadogradnju.';end if;
 select checksum into prior from adminpoint_meta.schema_migrations where version='0025_administration_scopes.sql';
 if found then
  if prior<>'845e9570d9c4b612e13013123ad625e263902b602963c6ae806221d5496d8f20' then raise exception 'Checksum migracije se razlikuje.';end if;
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
end $migration$;
-- Run only in the AdmiNova Supabase SQL Editor as operator, after migration 0025.
-- Does not create Auth users, change passwords, or alter FormaPoint/WebmailHR.
do $accounts$
declare system_account_id uuid; organization_account_id uuid; org uuid; matches integer;
begin
 select organization_id into org from adminpoint.projects where id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and name='FormaPoint';
 if org is null then raise exception 'Nije pronaden AdmiNova projekt FormaPoint.';end if;
 select count(*),min(id::text)::uuid into matches,system_account_id from auth.users where lower(email)='admin@adminova.online' and email_confirmed_at is not null;
 if matches<>1 then raise exception 'U AdmiNova Authentication kreirajte i potvrdite admin@adminova.online pa ponovno pokrenite cijelu skriptu.';end if;
 select count(*),min(id::text)::uuid into matches,organization_account_id from auth.users where lower(email)='admin@formapoint.online' and email_confirmed_at is not null;
 if matches<>1 then raise exception 'U AdmiNova Authentication potreban je jedan potvrden admin@formapoint.online.';end if;
 if exists(select 1 from adminpoint.profiles where id in(system_account_id,organization_account_id) and blocked) then raise exception 'Administratorski racun je blokiran; potrebna je zasebna provjera.';end if;
 insert into adminpoint.profiles(id,display_name) values(system_account_id,'Administrator sustava'),(organization_account_id,'Administrator organizacije FormaPoint') on conflict(id) do nothing;
 insert into adminpoint.administrators(user_id,organization_id) values(system_account_id,null) on conflict(user_id) where organization_id is null do update set active=true;
 insert into adminpoint.administrators(user_id,organization_id) values(organization_account_id,org) on conflict(user_id,organization_id) where organization_id is not null do update set active=true;
 -- An organization administrator must not retain an accidental global grant.
 update adminpoint.administrators set active=false where user_id=organization_account_id and (organization_id is null or organization_id<>org);
 -- Mailbox-only identities lose all AdmiNova access, including old sessions.
 update adminpoint.profiles set blocked=true,sessions_revoked_before=clock_timestamp() where id in(select id from auth.users where lower(email)='info@formapoint.online');
 update adminpoint.administrators set active=false where user_id in(select id from auth.users where lower(email)='info@formapoint.online');
 update adminpoint.memberships set active=false where user_id in(select id from auth.users where lower(email)='info@formapoint.online');
 update adminpoint.auth_sessions set revoked_at=clock_timestamp() where revoked_at is null and user_id in(select id from auth.users where lower(email)='info@formapoint.online');
end $accounts$;

commit;
select exists(select 1 from adminpoint.administrators a join auth.users u on u.id=a.user_id where lower(u.email)='admin@adminova.online' and a.organization_id is null and a.active) as system_administrator_ready,
 exists(select 1 from adminpoint.administrators a join auth.users u on u.id=a.user_id join adminpoint.projects p on p.organization_id=a.organization_id where lower(u.email)='admin@formapoint.online' and p.id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and a.active) as formapoint_administrator_ready,
 not exists(select 1 from adminpoint.profiles p join auth.users u on u.id=p.id where lower(u.email)='info@formapoint.online' and not p.blocked) as mailbox_without_administration;
