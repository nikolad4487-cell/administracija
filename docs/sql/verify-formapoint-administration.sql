-- Read-only configuration check. All columns should be true; not proof of live user login or business mutations.
select
 exists(select 1 from adminpoint_meta.schema_migrations where version='0008_formapoint_administration.sql') as migration_present,
 exists(select 1 from adminpoint.projects where id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and mode='adapter' and status='active') as project_ready,
 exists(select 1 from adminpoint.integrations where project_id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and adapter='formapoint' and enabled and configuration->>'source_origin'='https://heseilggogbtmqeuwlku.supabase.co' and configuration->>'read_only'='false' and configuration->>'access_mode'='administration') as administration_enabled,
 exists(select 1 from auth.users u join adminpoint.memberships m on m.user_id=u.id join adminpoint.role_permissions rp on rp.role_id=m.role_id where lower(u.email)='admin@formapoint.online' and u.email_confirmed_at is not null and m.active and m.project_id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and rp.permission='project.manage') as requested_owner_ready,
 exists(select 1 from pg_proc where oid=to_regprocedure('adminpoint.formapoint_admin_allowed(uuid)') and prosecdef and 'search_path=pg_catalog, adminpoint'=any(proconfig)) as gate_hardened,
 exists(select 1 from pg_class where oid=to_regclass('adminpoint.formapoint_uploads') and relrowsecurity) as transport_rls,
 not has_table_privilege('adminpoint_user','adminpoint.formapoint_uploads','INSERT') as direct_transport_allocation_denied,
 exists(select 1 from information_schema.columns where table_schema='adminpoint' and table_name='formapoint_uploads' and column_name='claimed') as completion_replay_guard;
