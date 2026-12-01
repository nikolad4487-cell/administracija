-- Read-only verification after supabase-storage-setup.sql.
-- Run as postgres in Supabase SQL Editor. No secrets or business records returned.
-- Every result column should be true. This does NOT replace a live file transfer test.
select
 (select count(*)=5 from adminpoint_meta.schema_migrations where version in
 ('0001_foundation.sql','0002_tenant_core.sql','0003_audit.sql','0004_document_storage.sql','0005_auth_sessions.sql')) as core_migrations_present,
 exists(select 1 from storage.buckets where id='adminpoint-documents'
  and not public and file_size_limit=2097152
  and allowed_mime_types @> array['text/plain','text/csv','application/pdf','image/png','image/jpeg']::text[])
 as private_bucket_configured,
 exists(select 1 from pg_class where oid='storage.objects'::regclass and relrowsecurity) as storage_rls_enabled,
 (select count(*)=5 from pg_policies where schemaname='storage' and tablename='objects'
  and policyname in ('adminpoint_private_guard','adminpoint_private_read','adminpoint_private_insert','adminpoint_no_update','adminpoint_no_delete')) as storage_policies_present,
 (select count(*)=3 from pg_policies where schemaname='storage' and tablename='objects'
  and policyname in ('adminpoint_private_guard','adminpoint_no_update','adminpoint_no_delete') and permissive='RESTRICTIVE') as restrictive_guards_present,
 exists(select 1 from pg_proc where oid=to_regprocedure('adminpoint.storage_allowed(text,text)') and prosecdef
  and exists(select 1 from unnest(proconfig) item where item like 'search_path=pg_catalog,%')) as helper_hardened,
 (select prosrc like '%auth.mfa_factors%' and prosrc like '%sessions_revoked_before%' and prosrc like '%sess.revoked_at%'
  from pg_proc where oid=to_regprocedure('adminpoint.storage_allowed(text,text)')) as mfa_and_session_guards_present,
 exists(select 1 from pg_roles where rolname='adminpoint_user' and not rolsuper and not rolbypassrls and not rolcanlogin) as runtime_role_restricted,
 exists(select 1 from pg_trigger where tgrelid='adminpoint.documents'::regclass and tgname='immutable_document_identity' and tgenabled='O') as document_identity_protected;
