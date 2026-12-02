-- Portal members read/write their own requests; project managers administer the project queue.
drop policy read_business on adminpoint.business_records;
create policy read_business on adminpoint.business_records for select to adminpoint_user using(adminpoint.business_allowed(organization_id,project_id,module_code) and (module_code not in('customer_portal','employee_portal') or created_by=adminpoint.actor() or adminpoint.allowed(organization_id,project_id,'project.manage')));
drop policy update_business on adminpoint.business_records;
create policy update_business on adminpoint.business_records for update to adminpoint_user using(adminpoint.business_allowed(organization_id,project_id,module_code,true) and (module_code not in('customer_portal','employee_portal') or created_by=adminpoint.actor() or adminpoint.allowed(organization_id,project_id,'project.manage'))) with check(adminpoint.business_allowed(organization_id,project_id,module_code,true) and (module_code not in('customer_portal','employee_portal') or created_by=adminpoint.actor() or adminpoint.allowed(organization_id,project_id,'project.manage')));
create function adminpoint.portal_employee(project uuid) returns uuid language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select r.id from adminpoint.business_records r where r.project_id=project and r.resource='employees' and not r.archived and r.data->>'user_id'=adminpoint.actor()::text and adminpoint.business_allowed(r.organization_id,project,'employee_portal') limit 1
$$;
revoke all on function adminpoint.portal_employee(uuid) from public;
grant execute on function adminpoint.portal_employee(uuid) to adminpoint_user;
create function adminpoint.guard_portal_request() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
begin
 if new.module_code in('customer_portal','employee_portal') and not adminpoint.allowed(new.organization_id,new.project_id,'project.manage') then
  if tg_op='INSERT' and new.data->>'status'<>'zaprimljen' then raise exception 'New portal request must be pending' using errcode='23514';end if;
  if tg_op='UPDATE' and new.data->>'status' is distinct from old.data->>'status' then raise exception 'Only managers decide portal requests' using errcode='23514';end if;
  if new.module_code='employee_portal' and (new.data->>'employee_id')::uuid is distinct from adminpoint.portal_employee(new.project_id) then raise exception 'Employee mapping mismatch' using errcode='23514';end if;
 end if;
 return new;
end $$;
create trigger portal_request_guard before insert or update on adminpoint.business_records for each row execute function adminpoint.guard_portal_request();
