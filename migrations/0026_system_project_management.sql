-- Central project management; no direct project-table write privileges are granted.
alter table adminpoint.projects add column management_revision integer not null default 1 check(management_revision>0);
alter table adminpoint.projects add column deleted_at timestamptz;
create function adminpoint.is_system_administrator() returns boolean language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select exists(select 1 from adminpoint.administrators a join adminpoint.profiles p on p.id=a.user_id where a.user_id=adminpoint.actor() and a.organization_id is null and a.active and not p.blocked)
$$;
create function adminpoint.system_project_snapshot() returns jsonb language plpgsql stable security definer set search_path=pg_catalog,adminpoint as $$
begin
 if not adminpoint.is_system_administrator() then raise exception 'System administration denied' using errcode='42501';end if;
 return jsonb_build_object(
 'organizations',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'name',o.name) order by o.name,o.id),'[]') from adminpoint.organizations o),
 'projects',(select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'organization_id',p.organization_id,'name',p.name,'description',p.description,'currency',p.currency,'language',p.language,'timezone',p.timezone,'mode',p.mode,'status',p.status,'revision',p.management_revision,'deleted_at',p.deleted_at,
 'administrators',(select coalesce(jsonb_agg(jsonb_build_object('id',m.user_id,'email',u.email,'display_name',f.display_name) order by f.display_name),'[]') from adminpoint.memberships m join adminpoint.profiles f on f.id=m.user_id left join auth.users u on u.id=m.user_id where m.project_id=p.id and m.active and not f.blocked and exists(select 1 from adminpoint.role_permissions rp where rp.role_id=m.role_id and rp.permission='project.manage'))
 ) order by p.name,p.id),'[]') from adminpoint.projects p));
end $$;
create function adminpoint.system_save_project(item uuid,expected integer,org uuid,org_name text,title text,detail text,money text,locale text,zone text,administrator_email text) returns uuid language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare saved_project uuid:=item; saved_organization uuid:=org; current_project adminpoint.projects%rowtype; assigned_user uuid; assigned_role uuid; matches integer;
begin
 if not adminpoint.is_system_administrator() then raise exception 'System administration denied' using errcode='42501';end if;
 if title is null or length(trim(title)) not between 1 and 200 or detail is null or length(detail)>4000 or money is null or money!~'^[A-Z]{3}$' or locale is null or locale!~'^[a-z]{2}(-[A-Z]{2})?$' or zone is null or not exists(select 1 from pg_timezone_names where name=zone) then raise exception 'Invalid project fields' using errcode='22023';end if;
 if saved_project is null then
  if expected<>0 then raise exception 'Project changed' using errcode='40001';end if;
  if saved_organization is null then
   if org_name is null or length(trim(org_name)) not between 1 and 200 then raise exception 'Organization required' using errcode='22023';end if;
   insert into adminpoint.organizations(name) values(trim(org_name)) returning id into saved_organization;
  elsif org_name is not null or not exists(select 1 from adminpoint.organizations where id=saved_organization) then raise exception 'Organization unavailable' using errcode='22023';end if;
  insert into adminpoint.projects(organization_id,name,description,currency,language,timezone) values(saved_organization,trim(title),detail,money,locale,zone) returning id into saved_project;
  insert into adminpoint.enabled_modules(organization_id,project_id,module_code,enabled) select saved_organization,saved_project,code,true from adminpoint.modules where code in('dashboard','access','settings');
 else
  select * into current_project from adminpoint.projects where id=saved_project for update;
  if not found or current_project.deleted_at is not null then raise exception 'Project unavailable' using errcode='P0002';end if;
  if expected is null or current_project.management_revision<>expected then raise exception 'Project changed' using errcode='40001';end if;
  if org is distinct from current_project.organization_id or org_name is not null then raise exception 'Organization cannot be moved' using errcode='22023';end if;
  update adminpoint.projects set name=trim(title),description=detail,currency=money,language=locale,timezone=zone,management_revision=management_revision+1 where id=saved_project;
 end if;
 if administrator_email is not null and length(trim(administrator_email))>0 then
  if lower(trim(administrator_email))='info@formapoint.online' then raise exception 'Mailbox cannot administer' using errcode='22023';end if;
  select count(*),min(id::text)::uuid into matches,assigned_user from auth.users where lower(email)=lower(trim(administrator_email)) and email_confirmed_at is not null;
  if matches<>1 then raise exception 'Confirmed Auth account required' using errcode='22023';end if;
  if exists(select 1 from adminpoint.profiles where id=assigned_user and blocked) then raise exception 'Account blocked' using errcode='22023';end if;
  insert into adminpoint.profiles(id,display_name) values(assigned_user,'Administrator projekta') on conflict(id) do nothing;
  perform pg_advisory_xact_lock(hashtextextended('adminova.access:'||saved_project::text,0));
  insert into adminpoint.roles(organization_id,project_id,name) values(saved_organization,saved_project,'Administrator projekta') on conflict(project_id,name) do update set name=excluded.name returning id into assigned_role;
  insert into adminpoint.role_permissions(organization_id,project_id,role_id,permission) select saved_organization,saved_project,assigned_role,code from adminpoint.permissions on conflict do nothing;
  insert into adminpoint.memberships(organization_id,project_id,user_id,role_id,active) values(saved_organization,saved_project,assigned_user,assigned_role,true) on conflict(project_id,user_id) do update set role_id=excluded.role_id,active=true;
  insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(saved_organization,saved_project,adminpoint.actor(),'system.project.administrator.assigned');
 end if;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(saved_organization,saved_project,adminpoint.actor(),case when item is null then 'system.project.created' else 'system.project.updated' end);
 return saved_project;
end $$;
create function adminpoint.system_project_lifecycle(item uuid,expected integer,operation text,confirmation text) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare target adminpoint.projects%rowtype;
begin
 if not adminpoint.is_system_administrator() then raise exception 'System administration denied' using errcode='42501';end if;
 select * into target from adminpoint.projects where id=item for update;
 if not found then raise exception 'Project unavailable' using errcode='P0002';end if;
 if expected is null or target.management_revision<>expected then raise exception 'Project changed' using errcode='40001';end if;
 if operation='delete' and target.deleted_at is null then
  if confirmation is distinct from target.name then raise exception 'Project name confirmation required' using errcode='22023';end if;
  update adminpoint.projects set status='archived',deleted_at=clock_timestamp(),management_revision=management_revision+1 where id=item;
  update adminpoint.project_connections set enabled=false where project_id=item and enabled;
 elsif operation='restore' and target.deleted_at is not null then
  update adminpoint.projects set status='active',deleted_at=null,management_revision=management_revision+1 where id=item;
 else raise exception 'Invalid lifecycle operation' using errcode='22023';end if;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(target.organization_id,item,adminpoint.actor(),'system.project.'||operation);
end $$;
revoke all on function adminpoint.is_system_administrator(),adminpoint.system_project_snapshot(),adminpoint.system_save_project(uuid,integer,uuid,text,text,text,text,text,text,text),adminpoint.system_project_lifecycle(uuid,integer,text,text) from public;
grant execute on function adminpoint.is_system_administrator(),adminpoint.system_project_snapshot(),adminpoint.system_save_project(uuid,integer,uuid,text,text,text,text,text,text,text),adminpoint.system_project_lifecycle(uuid,integer,text,text) to adminpoint_user;
