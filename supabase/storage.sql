-- Supabase only; run AFTER the numbered core migrations in a development project.
-- Requires the real Supabase auth and storage schemas. Never creates replacement schemas.
begin;
select pg_advisory_xact_lock(360001);
do $guard$ begin
 if to_regclass('storage.objects') is null or to_regprocedure('auth.uid()') is null or to_regprocedure('auth.jwt()') is null or to_regclass('auth.mfa_factors') is null then
  raise exception 'Potreban je Supabase Auth/Storage.';
 end if;
 if not exists(select 1 from pg_class where oid='storage.objects'::regclass and relrowsecurity) then
  raise exception 'Storage RLS mora biti ukljucen.';
 end if;
 if not exists(select 1 from adminpoint_meta.schema_migrations where version='0005_auth_sessions.sql') then
  raise exception 'Najprije primijenite temeljne migracije do 0005.';
 end if;
 if exists(select 1 from storage.buckets where id='adminpoint-documents' and public) then
  raise exception 'Postojeci spremnik je javan; potrebna je zasebna provjera prije promjene.';
 end if;
end $guard$;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('adminpoint-documents','adminpoint-documents',false,2097152,array['text/plain','text/csv','application/pdf','image/png','image/jpeg'])
 on conflict(id) do update set file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create or replace function adminpoint.storage_allowed(object_name text, required_permission text)
 returns boolean language sql stable security definer set search_path=pg_catalog,adminpoint as $body$
 select required_permission in ('documents.read','documents.write') and exists(
  select 1 from adminpoint.documents d
  join adminpoint.projects p on p.id=d.project_id and p.organization_id=d.organization_id
  join adminpoint.memberships m on m.project_id=p.id and m.organization_id=p.organization_id
  join adminpoint.profiles u on u.id=m.user_id
  join adminpoint.role_permissions rp on rp.role_id=m.role_id and rp.project_id=p.id and rp.organization_id=p.organization_id
  join adminpoint.enabled_modules e on e.project_id=p.id and e.organization_id=p.organization_id and e.module_code='documents'
  where m.user_id=auth.uid() and m.active and not u.blocked and p.status='active' and e.enabled
  -- Gateway verifies JWT signature/expiry; these claims must come from that JWT.
  and case when auth.jwt()->>'iat' ~ '^[0-9]{1,11}$'
   then to_timestamp((auth.jwt()->>'iat')::double precision)>=u.sessions_revoked_before else false end
  and coalesce(auth.jwt()->>'session_id','')<>''
  and not exists(select 1 from adminpoint.auth_sessions sess
   where sess.id::text=auth.jwt()->>'session_id' and sess.user_id=u.id and sess.revoked_at is not null)
  and (auth.jwt()->>'aal'='aal2' or not exists(
   select 1 from auth.mfa_factors factor where factor.user_id=u.id and factor.status='verified'))
  and rp.permission=required_permission
  and object_name=d.organization_id::text || '/' || d.project_id::text || '/' || d.storage_key::text
  and (required_permission='documents.read'
    or (required_permission='documents.write' and d.upload_state='pending'))
 );
$body$;
revoke all on function adminpoint.storage_allowed(text,text) from public;
grant usage on schema adminpoint to authenticated, anon;
grant execute on function adminpoint.storage_allowed(text,text) to authenticated, anon;
-- Restrictive guards also constrain any other permissive policies on storage.objects.
-- Do not grant UPDATE: objects are immutable, replacement requires a new storage key.
do $policies$ begin
 if not exists(select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='adminpoint_private_guard') then
  create policy adminpoint_private_guard on storage.objects as restrictive for all to public
  using(bucket_id<>'adminpoint-documents' or (current_user='authenticated' and adminpoint.storage_allowed(name,'documents.read')))
  with check(bucket_id<>'adminpoint-documents' or (current_user='authenticated' and adminpoint.storage_allowed(name,'documents.write')));
  create policy adminpoint_private_read on storage.objects for select to authenticated
   using(bucket_id='adminpoint-documents' and adminpoint.storage_allowed(name,'documents.read'));
  create policy adminpoint_private_insert on storage.objects for insert to authenticated
   with check(bucket_id='adminpoint-documents' and adminpoint.storage_allowed(name,'documents.write'));
  create policy adminpoint_no_update on storage.objects as restrictive for update to public
   using(bucket_id<>'adminpoint-documents') with check(bucket_id<>'adminpoint-documents');
  create policy adminpoint_no_delete on storage.objects as restrictive for delete to public
   using(bucket_id<>'adminpoint-documents');
 end if;
end $policies$;
commit;
select id,public,file_size_limit from storage.buckets where id='adminpoint-documents';
