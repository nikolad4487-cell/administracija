-- AdmiNova SQL Editor as postgres, read-only. All values should be true.
-- This verifies project preparation, not a successful FormaPoint administrator login.
select
 exists(select 1 from adminpoint_meta.schema_migrations where version='0007_formapoint_readonly.sql') as migration_present,
 exists(select 1 from adminpoint.projects where id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and name='FormaPoint' and mode='adapter' and status='active') as project_ready,
 exists(select 1 from auth.users u join adminpoint.memberships m on m.user_id=u.id join adminpoint.role_permissions rp on rp.role_id=m.role_id where lower(u.email)='admin@formapoint.online' and u.email_confirmed_at is not null and m.active and m.project_id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and rp.permission='project.manage') as requested_owner_ready,
 exists(select 1 from adminpoint.enabled_modules where project_id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and module_code='formapoint' and enabled) as module_enabled,
 exists(select 1 from adminpoint.integrations where project_id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and adapter='formapoint' and enabled and configuration->>'source_origin'='https://heseilggogbtmqeuwlku.supabase.co' and configuration->>'read_only'='true') as read_only_binding,
 exists(select 1 from pg_class where oid=to_regclass('adminpoint.formapoint_sessions') and relrowsecurity) as session_rls,
 not has_table_privilege('adminpoint_user','adminpoint.formapoint_sessions','INSERT') as direct_session_insert_denied,
 not has_table_privilege('adminpoint_user','adminpoint.formapoint_sessions','UPDATE') as direct_session_update_denied,
 exists(select 1 from pg_proc where oid=to_regprocedure('adminpoint.formapoint_allowed(uuid)') and prosecdef and 'search_path=pg_catalog, adminpoint'=any(proconfig)) as gate_hardened;
