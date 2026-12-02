alter table adminpoint.business_operations add column request_hash text not null default '' check(request_hash='' or request_hash~'^[0-9a-f]{64}$');
create or replace function adminpoint.guard_portal_request() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
declare employee uuid;
begin
 if new.module_code in('customer_portal','employee_portal') and not adminpoint.allowed(new.organization_id,new.project_id,'project.manage') then
  if tg_op='INSERT' and new.data->>'status' is distinct from 'zaprimljen' then raise exception 'New portal request must be pending' using errcode='23514';end if;
  if tg_op='UPDATE' and new.data->>'status' is distinct from old.data->>'status' then raise exception 'Only managers decide portal requests' using errcode='23514';end if;
  if new.module_code='employee_portal' then
   employee=adminpoint.portal_employee(new.project_id);
   if employee is null or (new.data->>'employee_id')::uuid is distinct from employee then raise exception 'Employee mapping mismatch' using errcode='23514';end if;
  end if;
 end if;
 return new;
end $$;
