-- Typed native/source contracts for catalog options, prices and campaign delivery.
insert into adminpoint.business_resource_contracts(resource,module_code) values
 ('service_options','catalog'),('service_option_values','catalog'),('price_schedules','catalog'),('price_history','catalog'),('newsletter_deliveries','newsletter'),('birthday_settings','promotions');
insert into adminpoint.business_reference_contracts(child_resource,field,parent_resource) values
 ('service_options','service_id','services'),('service_option_values','option_id','service_options'),('price_schedules','service_id','services'),('price_history','service_id','services'),('newsletter_deliveries','campaign_id','campaigns'),('newsletter_deliveries','subscriber_id','subscribers');
-- A native catalog price change also leaves an immutable, scoped price history.
create function adminpoint.log_native_price_change() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
begin
 if new.resource='services' and not new.archived and old.data->>'price_cents' is not null and new.data->>'price_cents' is not null and old.data->>'price_cents' is distinct from new.data->>'price_cents' then
  insert into adminpoint.business_records(organization_id,project_id,module_code,resource,data,created_by)
  values(new.organization_id,new.project_id,'catalog','price_history',jsonb_build_object('service_id',new.id,'old_cents',(old.data->>'price_cents')::bigint,'new_cents',(new.data->>'price_cents')::bigint,'created_at',clock_timestamp()),adminpoint.actor());
 end if;
 return new;
end $$;
create trigger native_price_history after update on adminpoint.business_records for each row execute function adminpoint.log_native_price_change();
create function adminpoint.guard_native_price_history() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
begin
 if old.resource='price_history' then raise exception 'Price history immutable' using errcode='23514';end if;
 return new;
end $$;
create trigger native_price_history_guard before update on adminpoint.business_records for each row execute function adminpoint.guard_native_price_history();
