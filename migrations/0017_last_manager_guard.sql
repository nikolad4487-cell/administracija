-- An active project role must retain project visibility; the last usable manager cannot be removed.
create or replace function adminpoint.assign_business_member(project uuid,member uuid,assigned_role uuid,enabled boolean) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare org uuid;
begin
 perform pg_advisory_xact_lock(hashtextextended('adminova.access:'||project::text,0));
 select organization_id into org from adminpoint.projects where id=project;
 if not adminpoint.allowed(org,project,'project.manage') or not adminpoint.business_allowed(org,project,'access',true) then raise exception 'Member management denied' using errcode='42501';end if;
 if not exists(select 1 from adminpoint.profiles where id=member and not blocked) or not exists(select 1 from adminpoint.roles where id=assigned_role and project_id=project and organization_id=org) then raise exception 'Member or role unavailable' using errcode='22023';end if;
 if enabled and not exists(select 1 from adminpoint.role_permissions where role_id=assigned_role and permission='project.read') then raise exception 'Active members require project read permission' using errcode='22023';end if;
 if member=adminpoint.actor() and (not enabled or not exists(select 1 from adminpoint.role_permissions where role_id=assigned_role and permission='project.manage')) then
  if not exists(select 1 from adminpoint.memberships m join adminpoint.role_permissions rp on rp.role_id=m.role_id join adminpoint.profiles p on p.id=m.user_id where m.project_id=project and m.active and not p.blocked and m.user_id<>member and rp.permission='project.manage' and exists(select 1 from adminpoint.role_permissions reader where reader.role_id=m.role_id and reader.permission='project.read')) then raise exception 'Last manager cannot be removed' using errcode='22023';end if;
 end if;
 insert into adminpoint.memberships(organization_id,project_id,user_id,role_id,active) values(org,project,member,assigned_role,enabled) on conflict(project_id,user_id) do update set role_id=excluded.role_id,active=excluded.active;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(org,project,adminpoint.actor(),'access.member.updated');
end $$;
revoke all on function adminpoint.assign_business_member(uuid,uuid,uuid,boolean) from public;
grant execute on function adminpoint.assign_business_member(uuid,uuid,uuid,boolean) to adminpoint_user;
