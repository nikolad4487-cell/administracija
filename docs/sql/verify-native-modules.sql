-- Configuration/schema verification only. Not proof of source login, delivery or payments.
select
 (select count(*)=14 from adminpoint_meta.schema_migrations where version in('0009_native_business_modules.sql','0010_project_connections.sql','0011_business_invariants.sql','0012_portal_privacy.sql','0013_operation_replay_and_portal_guards.sql','0014_native_dependency_closure.sql','0015_connection_audit.sql','0016_delegated_source_permissions.sql','0017_last_manager_guard.sql','0018_archive_restore.sql','0019_cross_provider_references.sql','0020_requested_native_activation.sql','0021_catalog_and_campaign_details.sql','0022_linked_order_context.sql')) as migrations_present,
 exists(select 1 from pg_class where oid=to_regclass('adminpoint.business_records') and relrowsecurity) as native_data_rls,
 exists(select 1 from pg_class where oid=to_regclass('adminpoint.project_connections') and relrowsecurity) as connection_rls,
 exists(select 1 from pg_trigger where tgrelid=to_regclass('adminpoint.business_records') and tgname='business_record_guard') as immutable_data_guard,
 exists(select 1 from pg_trigger where tgrelid=to_regclass('adminpoint.business_records') and tgname='portal_request_guard') as private_portal_guard,
 exists(select 1 from pg_indexes where schemaname='adminpoint' and indexname='business_payment_reference') as payment_replay_guard,
 (select count(*)>=16 from adminpoint.business_providers where project_id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and provider='formapoint') as explicit_project_bindings,
 not exists(select 1 from adminpoint.enabled_modules e join adminpoint.modules m on m.code=e.module_code cross join lateral unnest(m.dependencies) d(code) where e.project_id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and e.enabled and not exists(select 1 from adminpoint.enabled_modules dep where dep.project_id=e.project_id and dep.module_code=d.code and dep.enabled)) as module_dependencies_ready,
 not exists(select 1 from adminpoint.modules m where m.status='available' and not exists(select 1 from adminpoint.enabled_modules e where e.project_id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and e.module_code=m.code and e.enabled)) as requested_modules_enabled;
