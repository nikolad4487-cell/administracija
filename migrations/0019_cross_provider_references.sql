-- Typed resource metadata and cross-provider identity references. No source business rows are copied.
create table adminpoint.business_resource_contracts(resource text primary key,module_code text not null references adminpoint.modules,unique(resource,module_code));
create table adminpoint.business_reference_contracts(child_resource text not null references adminpoint.business_resource_contracts,field text not null,parent_resource text not null references adminpoint.business_resource_contracts,primary key(child_resource,field));
alter table adminpoint.business_resource_contracts enable row level security;
alter table adminpoint.business_reference_contracts enable row level security;
grant select on adminpoint.business_resource_contracts,adminpoint.business_reference_contracts to adminpoint_user;
create policy metadata on adminpoint.business_resource_contracts for select to adminpoint_user using(true);
create policy metadata on adminpoint.business_reference_contracts for select to adminpoint_user using(true);
insert into adminpoint.business_resource_contracts(resource,module_code) values
('contacts','clients'),
('opportunities','clients'),
('activities','clients'),
('mail_drafts','email'),
('mail_templates','email'),
('registry_entries','registry'),
('contracts','contracts'),
('transactions','finance'),
('invoices','invoices'),
('invoice_lines','invoices'),
('accounts','accounting'),
('journals','accounting'),
('journal_lines','accounting'),
('services','catalog'),
('categories','catalog'),
('variants','catalog'),
('orders','orders'),
('order_items','orders'),
('order_history','orders'),
('suppliers','procurement'),
('purchase_orders','procurement'),
('locations','inventory'),
('stock_movements','inventory'),
('boms','manufacturing'),
('bom_lines','manufacturing'),
('work_orders','manufacturing'),
('assets','assets'),
('asset_services','assets'),
('departments','hr'),
('employees','hr'),
('leave_requests','hr'),
('time_entries','hr'),
('business_projects','projects'),
('tasks','tasks'),
('events','calendar'),
('messages','communications'),
('tickets','support'),
('contact_requests','support'),
('articles','knowledge'),
('client_requests','customer_portal'),
('employee_requests','employee_portal'),
('automation_rules','automation'),
('field_definitions','custom_fields'),
('coupons','promotions'),
('promotion_campaigns','promotions'),
('promotion_deliveries','promotions'),
('processing_settings','payments'),
('payment_methods','payments'),
('payments','payments'),
('refunds','payments'),
('quotes','invoices'),
('pages','content'),
('portfolio','content'),
('newsletter_templates','newsletter'),
('subscribers','newsletter'),
('campaigns','newsletter'),
('seo_pages','seo'),
('seo_redirects','seo'),
('brand_assets','branding'),
('seo_articles','seo'),
('seo_reviews','seo'),
('site_settings','settings'),
('business_settings','settings'),
('source_users','access'),
('order_files','orders'),
('ticket_replies','support'),
('project_contacts','access'),
('project_preferences','settings');
insert into adminpoint.business_reference_contracts(child_resource,field,parent_resource) values
('opportunities','client_id','contacts'),
('activities','client_id','contacts'),
('registry_entries','client_id','contacts'),
('contracts','client_id','contacts'),
('transactions','client_id','contacts'),
('invoices','client_id','contacts'),
('invoice_lines','invoice_id','invoices'),
('journal_lines','journal_id','journals'),
('journal_lines','account_id','accounts'),
('variants','service_id','services'),
('orders','client_id','contacts'),
('order_items','order_id','orders'),
('order_history','order_id','orders'),
('purchase_orders','supplier_id','suppliers'),
('stock_movements','service_id','services'),
('stock_movements','location_id','locations'),
('boms','service_id','services'),
('bom_lines','bom_id','boms'),
('bom_lines','service_id','services'),
('work_orders','bom_id','boms'),
('work_orders','location_id','locations'),
('asset_services','asset_id','assets'),
('employees','department_id','departments'),
('leave_requests','employee_id','employees'),
('time_entries','employee_id','employees'),
('time_entries','task_id','tasks'),
('business_projects','client_id','contacts'),
('tasks','business_project_id','business_projects'),
('client_requests','client_id','contacts'),
('employee_requests','employee_id','employees'),
('ticket_replies','ticket_id','tickets');
alter table adminpoint.business_records add constraint typed_business_resource foreign key(resource,module_code) references adminpoint.business_resource_contracts(resource,module_code);
create table adminpoint.business_external_references(
 organization_id uuid not null,project_id uuid not null,resource text not null,module_code text not null,external_id uuid not null,provider text not null check(provider='formapoint'),verified_at timestamptz not null default clock_timestamp(),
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
 if new.archived and not old.archived and adminpoint.business_reference_in_use(new.project_id,new.resource,new.id) then raise exception 'Record still referenced' using errcode='23514';end if;
 return new;
end $$;
create trigger business_archive_links before update on adminpoint.business_records for each row execute function adminpoint.guard_business_archive_links();

create or replace function adminpoint.guard_business_record() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
declare parent adminpoint.business_records;ledger record;parent_key text;parent_resource text;stock numeric;
begin
 perform pg_advisory_xact_lock(hashtextextended('adminova.business:'||new.project_id::text,0));
 if tg_op='UPDATE' then
  if (new.id,new.organization_id,new.project_id,new.module_code,new.resource,new.created_by,new.created_at) is distinct from (old.id,old.organization_id,old.project_id,old.module_code,old.resource,old.created_by,old.created_at) then raise exception 'Record identity immutable' using errcode='23514';end if;
  if old.resource in('invoices','journals') and old.data->>'status' in('izdan','plaćen','storniran','proknjiženo') then raise exception 'Posted document immutable' using errcode='23514';end if;
  if old.resource='stock_movements' then raise exception 'Stock movement immutable' using errcode='23514';end if;
  if old.archived and (new.archived or new.data is distinct from old.data) then raise exception 'Archived record immutable' using errcode='23514';end if;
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
  if not adminpoint.business_reference_exists(new.project_id,'locations',(new.data->>'location_id')::uuid) or not adminpoint.business_reference_exists(new.project_id,'services',(new.data->>'service_id')::uuid) then raise exception 'Stock reference unavailable' using errcode='23503';end if;
  select coalesce(sum(case when data->>'direction'='ulaz' then (data->>'quantity')::numeric else -(data->>'quantity')::numeric end),0) into stock from adminpoint.business_records where project_id=new.project_id and resource='stock_movements' and data->>'service_id'=new.data->>'service_id' and data->>'location_id'=new.data->>'location_id' and not archived;
  if new.data->>'direction'='izlaz' and stock<(new.data->>'quantity')::numeric then raise exception 'Insufficient stock' using errcode='23514';end if;
 end if;
 new.updated_at=clock_timestamp();return new;
end $$;

