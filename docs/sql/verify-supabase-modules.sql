-- Read-only. Run as postgres after supabase-modules-setup.sql. Every column should be true.
select
 exists(select 1 from adminpoint_meta.schema_migrations where version='0006_module_registry.sql') as migration_present,
 exists(select 1 from adminpoint.modules where code='documents' and status='available') as documents_available,
 exists(select 1 from adminpoint.modules where code='orders' and status='planned') as unimplemented_orders_not_available,
 exists(select 1 from adminpoint.modules where code='formapoint' and status in ('planned','available')) as adapter_catalogue_present,
 exists(select 1 from pg_proc where oid=to_regprocedure('adminpoint.set_project_module(uuid,text,boolean)') and prosecdef and 'search_path=pg_catalog, adminpoint'=any(proconfig)) as activation_helper_hardened,
 has_function_privilege('adminpoint_user','adminpoint.set_project_module(uuid,text,boolean)','EXECUTE') as activation_callable,
 not has_table_privilege('adminpoint_user','adminpoint.enabled_modules','INSERT') as direct_activation_insert_denied,
 not has_table_privilege('adminpoint_user','adminpoint.enabled_modules','UPDATE') as direct_activation_update_denied,
 not has_table_privilege('adminpoint_user','adminpoint.modules','UPDATE') as catalogue_update_denied,
 exists(select 1 from pg_trigger where tgrelid='adminpoint.enabled_modules'::regclass and tgname='audit_modules' and tgenabled='O') as activation_audited;
