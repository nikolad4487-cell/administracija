-- A manual bank reference may be recorded only once per project/provider.
create unique index business_payment_reference on adminpoint.business_records(project_id,(data->>'provider'),(data->>'reference')) where resource='payments' and data->>'reference' is not null;
-- Line amounts are validated independently of the browser and cannot be negative or two-sided.
create function adminpoint.guard_business_amounts() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
declare d numeric;c numeric;
begin
 if new.resource='journal_lines' then
  d=coalesce((new.data->>'debit_cents')::numeric,0);c=coalesce((new.data->>'credit_cents')::numeric,0);
  if d<0 or c<0 or (d>0)=(c>0) or trunc(d)<>d or trunc(c)<>c then raise exception 'Invalid journal line' using errcode='23514';end if;
 end if;
 if new.resource='invoice_lines' and (coalesce((new.data->>'quantity')::numeric,0)<=0 or coalesce((new.data->>'unit_cents')::numeric,-1)<0 or coalesce((new.data->>'vat_percent')::numeric,-1) not between 0 and 100) then raise exception 'Invalid invoice line' using errcode='23514';end if;
 return new;
end $$;
create trigger business_amount_guard before insert or update on adminpoint.business_records for each row execute function adminpoint.guard_business_amounts();
