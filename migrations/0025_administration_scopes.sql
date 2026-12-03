-- Elevated assignments are operator-managed, separate from project roles.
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
 where u.id=adminpoint.actor() and not u.blocked and p.status='active'
 and exists(select 1 from adminpoint.permissions where code=perm)
 and (exists(select 1 from adminpoint.administrators a where a.user_id=u.id and a.active and (a.organization_id is null or a.organization_id=org))
 or exists(select 1 from adminpoint.memberships m join adminpoint.role_permissions rp on rp.role_id=m.role_id and rp.organization_id=m.organization_id and rp.project_id=m.project_id
 where m.user_id=u.id and m.active and m.organization_id=org and m.project_id=project and rp.permission=perm)))
$$;
revoke all on function adminpoint.allowed(uuid,uuid,text) from public;
grant execute on function adminpoint.allowed(uuid,uuid,text) to adminpoint_user;
