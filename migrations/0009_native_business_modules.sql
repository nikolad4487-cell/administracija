-- Shared native module storage, isolated by both organization and project.
-- Source-owned FormaPoint records remain in their source database.
create table adminpoint.business_records (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null,project_id uuid not null,
 module_code text not null references adminpoint.modules(code), resource text not null check(resource~'^[a-z][a-z0-9_]{0,63}$'),
 data jsonb not null check(jsonb_typeof(data)='object' and octet_length(data::text)<=65536),
 revision integer not null default 1 check(revision>0), archived boolean not null default false,
 created_by uuid not null references adminpoint.profiles, created_at timestamptz not null default clock_timestamp(),updated_at timestamptz not null default clock_timestamp(),
 foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id),unique(project_id,id)
);
create index business_records_scope on adminpoint.business_records(project_id,module_code,resource,created_at desc,id) where not archived;
alter table adminpoint.business_records enable row level security;
create function adminpoint.business_allowed(org uuid,project uuid,module text,writing boolean default false) returns boolean language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select adminpoint.allowed(org,project,'project.read') and (adminpoint.allowed(org,project,'project.manage') or (adminpoint.allowed(org,project,'module.'||module||'.read') and (not writing or adminpoint.allowed(org,project,'module.'||module||'.write'))))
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
 perform pg_advisory_xact_lock(hashtextextended('adminova.business:'||new.project_id::text,0));
 if tg_op='UPDATE' then
  if (new.id,new.organization_id,new.project_id,new.module_code,new.resource,new.created_by,new.created_at) is distinct from (old.id,old.organization_id,old.project_id,old.module_code,old.resource,old.created_by,old.created_at) then raise exception 'Record identity immutable' using errcode='23514';end if;
  if old.resource in('invoices','journals') and old.data->>'status' in('izdan','plaćen','storniran','proknjiženo') then raise exception 'Posted document immutable' using errcode='23514';end if;
  if old.resource='stock_movements' then raise exception 'Stock movement immutable' using errcode='23514';end if;
  if old.archived then raise exception 'Archived record immutable' using errcode='23514';end if;
  new.revision=old.revision+1;
 else
  new.created_by=adminpoint.actor();new.revision=1;new.created_at=clock_timestamp();
 end if;
 if new.resource in('journal_lines','invoice_lines') then
  parent_key=case when new.resource='journal_lines' then 'journal_id' else 'invoice_id' end;
  parent_resource=case when new.resource='journal_lines' then 'journals' else 'invoices' end;
  if tg_op='UPDATE' then
   select * into parent from adminpoint.business_records p where p.project_id=old.project_id and p.resource=parent_resource and p.id=(old.data->>parent_key)::uuid;
   if parent.data->>'status' in('izdan','plaćen','storniran','proknjiženo') then raise exception 'Posted lines immutable' using errcode='23514';end if;
  end if;
  select * into parent from adminpoint.business_records p where p.project_id=new.project_id and p.resource=parent_resource and p.id=(new.data->>parent_key)::uuid and not p.archived;
  if not found then raise exception 'Parent unavailable' using errcode='23503';end if;
  if parent.data->>'status' in('izdan','plaćen','storniran','proknjiženo') then raise exception 'Posted lines immutable' using errcode='23514';end if;
 end if;
 if new.resource='journals' and new.data->>'status'='proknjiženo' then
  if tg_op='INSERT' then raise exception 'Draft required' using errcode='23514';end if;
  select count(*) as count,coalesce(sum((data->>'debit_cents')::numeric),0) as debit,coalesce(sum((data->>'credit_cents')::numeric),0) as credit into ledger from adminpoint.business_records where project_id=new.project_id and resource='journal_lines' and data->>'journal_id'=new.id::text and not archived;
  if ledger.count<2 or ledger.debit<=0 or ledger.debit<>ledger.credit then raise exception 'Unbalanced journal' using errcode='23514';end if;
 end if;
 if new.resource='invoices' and new.data->>'status' in('izdan','plaćen','storniran') then
  if tg_op='INSERT' or not exists(select 1 from adminpoint.business_records r where r.project_id=new.project_id and r.resource='invoice_lines' and r.data->>'invoice_id'=new.id::text and not r.archived) then raise exception 'Invoice items required' using errcode='23514';end if;
 end if;
 if new.resource='stock_movements' then
  if new.data->>'direction' not in('ulaz','izlaz') or coalesce((new.data->>'quantity')::numeric,0)<=0 or (new.data->>'quantity')::numeric<>trunc((new.data->>'quantity')::numeric) then raise exception 'Invalid stock movement' using errcode='23514';end if;
  if not exists(select 1 from adminpoint.business_records r where r.project_id=new.project_id and r.resource='locations' and r.id=(new.data->>'location_id')::uuid and not r.archived) or not exists(select 1 from adminpoint.business_records r where r.project_id=new.project_id and r.resource='services' and r.id=(new.data->>'service_id')::uuid and not r.archived) then raise exception 'Stock reference unavailable' using errcode='23503';end if;
  select coalesce(sum(case when data->>'direction'='ulaz' then (data->>'quantity')::numeric else -(data->>'quantity')::numeric end),0) into stock from adminpoint.business_records where project_id=new.project_id and resource='stock_movements' and data->>'service_id'=new.data->>'service_id' and data->>'location_id'=new.data->>'location_id' and not archived;
  if new.data->>'direction'='izlaz' and stock<(new.data->>'quantity')::numeric then raise exception 'Insufficient stock' using errcode='23514';end if;
 end if;
 new.updated_at=clock_timestamp();return new;
end $$;
create trigger business_record_guard before insert or update on adminpoint.business_records for each row execute function adminpoint.guard_business_record();
create function adminpoint.audit_business_record() returns trigger language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
begin
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(new.organization_id,new.project_id,adminpoint.actor(),'business.'||new.module_code||'.'||new.resource||'.'||case when tg_op='INSERT' then 'created' when new.archived then 'archived' else 'updated' end);
 return new;
end $$;
create trigger business_record_audit after insert or update on adminpoint.business_records for each row execute function adminpoint.audit_business_record();
-- Project integration routing, never a global browser-level switch.
create table adminpoint.business_providers (
 organization_id uuid not null,project_id uuid not null,module_code text not null references adminpoint.modules,
 provider text not null check(provider='formapoint'),primary key(project_id,module_code),
 foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id)
);
alter table adminpoint.business_providers enable row level security;
grant select on adminpoint.business_providers to adminpoint_user;
create policy project_provider on adminpoint.business_providers for select to adminpoint_user using(adminpoint.allowed(organization_id,project_id,'project.read'));
-- Only modules whose native record contracts exist are made available here. Advanced workflows have separate gates.
update adminpoint.modules set status='available',version='0.3.0',required_permissions=array['project.read','project.manage']
where code in('clients','email','registry','contracts','finance','invoices','accounting','catalog','orders','procurement','inventory','manufacturing','assets','hr','projects','tasks','calendar','communications','support','knowledge','customer_portal','employee_portal','automation','analytics','custom_fields','access','audit','settings','promotions','payments','content','newsletter','seo','branding','dashboard');

insert into adminpoint.permissions(code) select 'module.'||m.code||'.'||p.kind from adminpoint.modules m cross join(values('read'),('write')) p(kind) on conflict do nothing;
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
create policy own_alert on adminpoint.business_alerts for select to adminpoint_user using(recipient_id=adminpoint.actor() and adminpoint.allowed(organization_id,project_id,'project.read'));
create policy create_alert on adminpoint.business_alerts for insert to adminpoint_user with check(recipient_id=adminpoint.actor() and adminpoint.business_allowed(organization_id,project_id,'automation',true) and exists(select 1 from adminpoint.business_records r where r.id=record_id and r.project_id=business_alerts.project_id));
-- Audited role changes are limited to the caller's own project, not the global Auth directory.
create function adminpoint.manage_business_role(project uuid,role_name text,codes text[]) returns uuid language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare org uuid;result uuid;
begin
 select organization_id into org from adminpoint.projects where id=project;
 if not adminpoint.allowed(org,project,'project.manage') or not adminpoint.business_allowed(org,project,'access',true) then raise exception 'Role management denied' using errcode='42501';end if;
 if length(trim(role_name)) not between 1 and 100 or cardinality(codes)>200 or exists(select 1 from unnest(codes)c where not exists(select 1 from adminpoint.permissions p where p.code=c)) then raise exception 'Invalid role' using errcode='22023';end if;
 insert into adminpoint.roles(organization_id,project_id,name) values(org,project,trim(role_name)) returning id into result;
 insert into adminpoint.role_permissions(organization_id,project_id,role_id,permission) select org,project,result,c from(select distinct unnest(codes)c) p;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(org,project,adminpoint.actor(),'access.role.created');return result;
end $$;
revoke all on function adminpoint.manage_business_role(uuid,text,text[]) from public;
grant execute on function adminpoint.manage_business_role(uuid,text,text[]) to adminpoint_user;
create function adminpoint.assign_business_member(project uuid,member uuid,assigned_role uuid,enabled boolean) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare org uuid;
begin
 perform pg_advisory_xact_lock(hashtextextended('adminova.access:'||project::text,0));
 select organization_id into org from adminpoint.projects where id=project;
 if not adminpoint.allowed(org,project,'project.manage') or not adminpoint.business_allowed(org,project,'access',true) then raise exception 'Member management denied' using errcode='42501';end if;
 if not exists(select 1 from adminpoint.profiles where id=member and not blocked) or not exists(select 1 from adminpoint.roles where id=assigned_role and project_id=project and organization_id=org) then raise exception 'Member or role unavailable' using errcode='22023';end if;
 if member=adminpoint.actor() and (not enabled or not exists(select 1 from adminpoint.role_permissions where role_id=assigned_role and permission='project.manage')) then
  if not exists(select 1 from adminpoint.memberships m join adminpoint.role_permissions rp on rp.role_id=m.role_id join adminpoint.profiles p on p.id=m.user_id where m.project_id=project and m.active and not p.blocked and m.user_id<>member and rp.permission='project.manage') then raise exception 'Last manager cannot be removed' using errcode='22023';end if;
 end if;
 insert into adminpoint.memberships(organization_id,project_id,user_id,role_id,active) values(org,project,member,assigned_role,enabled) on conflict(project_id,user_id) do update set role_id=excluded.role_id,active=excluded.active;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(org,project,adminpoint.actor(),'access.member.updated');
end $$;
revoke all on function adminpoint.assign_business_member(uuid,uuid,uuid,boolean) from public;
grant execute on function adminpoint.assign_business_member(uuid,uuid,uuid,boolean) to adminpoint_user;
create function adminpoint.business_members(project uuid) returns table(user_id uuid,display_name text,role_id uuid,role_name text,active boolean) language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select m.user_id,p.display_name,r.id,r.name,m.active from adminpoint.memberships m join adminpoint.profiles p on p.id=m.user_id join adminpoint.roles r on r.id=m.role_id
 where m.project_id=project and adminpoint.allowed(m.organization_id,project,'project.manage') and adminpoint.business_allowed(m.organization_id,project,'access')
$$;
revoke all on function adminpoint.business_members(uuid) from public;
grant execute on function adminpoint.business_members(uuid) to adminpoint_user;
