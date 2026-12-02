-- Restore an archived native record without changing its contents or identity.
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
  if not exists(select 1 from adminpoint.business_records r where r.project_id=new.project_id and r.resource='locations' and r.id=(new.data->>'location_id')::uuid and not r.archived) or not exists(select 1 from adminpoint.business_records r where r.project_id=new.project_id and r.resource='services' and r.id=(new.data->>'service_id')::uuid and not r.archived) then raise exception 'Stock reference unavailable' using errcode='23503';end if;
  select coalesce(sum(case when data->>'direction'='ulaz' then (data->>'quantity')::numeric else -(data->>'quantity')::numeric end),0) into stock from adminpoint.business_records where project_id=new.project_id and resource='stock_movements' and data->>'service_id'=new.data->>'service_id' and data->>'location_id'=new.data->>'location_id' and not archived;
  if new.data->>'direction'='izlaz' and stock<(new.data->>'quantity')::numeric then raise exception 'Insufficient stock' using errcode='23514';end if;
 end if;
 new.updated_at=clock_timestamp();return new;
end $$;

create or replace function adminpoint.audit_business_record() returns trigger language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
begin
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(new.organization_id,new.project_id,adminpoint.actor(),'business.'||new.module_code||'.'||new.resource||'.'||case when tg_op='INSERT' then 'created' when new.archived then 'archived' when old.archived then 'restored' else 'updated' end);
 return new;
end $$;
