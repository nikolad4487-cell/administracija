-- Explicit full-administration binding; the original FormaPoint continues enforcing its own RLS/ADMIN rules.
create or replace function adminpoint.formapoint_allowed(project uuid) returns boolean language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select exists(select 1 from adminpoint.projects p
 join adminpoint.enabled_modules e on e.project_id=p.id and e.organization_id=p.organization_id and e.module_code='formapoint' and e.enabled
 join adminpoint.integrations i on i.project_id=p.id and i.organization_id=p.organization_id and i.adapter='formapoint' and i.enabled
 where p.id=project and p.mode='adapter' and i.configuration->>'source_origin'='https://heseilggogbtmqeuwlku.supabase.co'
 and (i.configuration->>'read_only'='true' or (i.configuration->>'read_only'='false' and i.configuration->>'access_mode'='administration'))
 and adminpoint.allowed(p.organization_id,p.id,'project.read') and adminpoint.allowed(p.organization_id,p.id,'project.manage'))
$$;
create function adminpoint.formapoint_admin_allowed(project uuid) returns boolean language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select adminpoint.formapoint_allowed(project) and exists(select 1 from adminpoint.integrations i where i.project_id=project and i.adapter='formapoint' and i.enabled and i.configuration->>'source_origin'='https://heseilggogbtmqeuwlku.supabase.co' and i.configuration->>'read_only'='false' and i.configuration->>'access_mode'='administration')
$$;
revoke all on function adminpoint.formapoint_admin_allowed(uuid) from public;
grant execute on function adminpoint.formapoint_admin_allowed(uuid) to adminpoint_user;
create or replace function adminpoint.guard_formapoint_activation() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
begin
 if new.module_code='formapoint' and new.enabled and not exists(select 1 from adminpoint.projects p join adminpoint.integrations i on i.project_id=p.id and i.organization_id=p.organization_id where p.id=new.project_id and p.mode='adapter' and i.adapter='formapoint' and i.enabled and i.configuration->>'source_origin'='https://heseilggogbtmqeuwlku.supabase.co' and (i.configuration->>'read_only'='true' or(i.configuration->>'read_only'='false' and i.configuration->>'access_mode'='administration'))) then raise exception 'FormaPoint binding missing' using errcode='22023';end if;return new;
end $$;
-- Fixed, payload-free audit. Requests never supply free-form audit content.
create function adminpoint.record_formapoint_admin_event(project uuid,operation text) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare org uuid;
begin
 if not adminpoint.formapoint_admin_allowed(project) then raise exception 'Administration unavailable' using errcode='42501';end if;
 if operation !~ '^(GET|HEAD|POST|PATCH|PUT|DELETE)\.[a-z_]+\.(started|succeeded|failed)$' or length(operation)>100 then raise exception 'Invalid audit operation' using errcode='22023';end if;
 select organization_id into org from adminpoint.projects where id=project;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(org,project,adminpoint.actor(),'formapoint.admin.'||operation);
end $$;
revoke all on function adminpoint.record_formapoint_admin_event(uuid,text) from public;
grant execute on function adminpoint.record_formapoint_admin_event(uuid,text) to adminpoint_user;
-- Temporary transport for uploads above the hosting request limit. No source token or password is stored.
create table adminpoint.formapoint_uploads(
 id uuid primary key default gen_random_uuid(),project_id uuid not null references adminpoint.projects,user_id uuid not null references adminpoint.profiles,
 local_session_id uuid not null,source_hash text not null check(source_hash~'^[0-9a-f]{64}$'),
 target text not null check(target='supabase'),path text not null check(length(path)<1000),method text not null check(method in('POST','PUT')),
 content_type text not null check(length(content_type)<300 and content_type !~ E'[\r\n]'),size_bytes integer not null check(size_bytes between 1 and 23068672),
 claimed boolean not null default false,created_at timestamptz not null default now(),expires_at timestamptz not null default(now()+interval '10 minutes')
);
create table adminpoint.formapoint_upload_parts(upload_id uuid not null references adminpoint.formapoint_uploads on delete cascade,part integer not null check(part between 0 and 7),data bytea not null check(octet_length(data) between 1 and 3145728),primary key(upload_id,part));
alter table adminpoint.formapoint_uploads enable row level security;
alter table adminpoint.formapoint_upload_parts enable row level security;
grant select,insert,delete on adminpoint.formapoint_uploads to adminpoint_user;
grant select,insert on adminpoint.formapoint_upload_parts to adminpoint_user;
create policy own on adminpoint.formapoint_uploads for all to adminpoint_user using(user_id=adminpoint.actor() and expires_at>clock_timestamp() and adminpoint.formapoint_admin_allowed(project_id)) with check(user_id=adminpoint.actor() and expires_at<=clock_timestamp()+interval '10 minutes' and expires_at>clock_timestamp() and adminpoint.formapoint_admin_allowed(project_id));
create policy own on adminpoint.formapoint_upload_parts for all to adminpoint_user using(exists(select 1 from adminpoint.formapoint_uploads u where u.id=upload_id)) with check(exists(select 1 from adminpoint.formapoint_uploads u where u.id=upload_id and not u.claimed and part*3145728+octet_length(data)<=u.size_bytes));
create function adminpoint.cleanup_formapoint_uploads() returns void language sql security definer set search_path=pg_catalog,adminpoint as $$delete from adminpoint.formapoint_uploads where expires_at<=clock_timestamp()$$;
revoke all on function adminpoint.cleanup_formapoint_uploads() from public;
grant execute on function adminpoint.cleanup_formapoint_uploads() to adminpoint_user;
update adminpoint.modules set name='FormaPoint administracija',description='Postojeće FormaPoint administracijske stranice i akcije uz zasebnu prijavu i eksplicitnu administratorsku konfiguraciju.',version='0.2.0' where code='formapoint';
revoke insert on adminpoint.formapoint_uploads from adminpoint_user;
create function adminpoint.begin_formapoint_upload(project uuid,sid uuid,hash text,p_target text,p_path text,p_method text,p_type text,p_size integer) returns uuid language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare result uuid;
begin
 perform pg_advisory_xact_lock(360008);
 perform adminpoint.cleanup_formapoint_uploads();
 if not adminpoint.formapoint_admin_allowed(project) or not exists(select 1 from adminpoint.formapoint_sessions where project_id=project and user_id=adminpoint.actor() and local_session_id=sid and token_hash=hash and revoked_at is null and expires_at>clock_timestamp()) then raise exception 'Session unavailable' using errcode='42501';end if;
 if p_target<>'supabase' or p_path !~ '^/(functions/v1/(upload|admin-tools)|storage/v1/object/)' then raise exception 'Upload target invalid' using errcode='22023';end if;
 if (select coalesce(sum(size_bytes),0) from adminpoint.formapoint_uploads)+p_size>67108864 then raise exception 'Temporary upload capacity reached' using errcode='54000';end if;
 insert into adminpoint.formapoint_uploads(project_id,user_id,local_session_id,source_hash,target,path,method,content_type,size_bytes)values(project,adminpoint.actor(),sid,hash,p_target,p_path,p_method,p_type,p_size) returning id into result;
 return result;
end $$;
revoke all on function adminpoint.begin_formapoint_upload(uuid,uuid,text,text,text,text,text,integer) from public;
grant execute on function adminpoint.begin_formapoint_upload(uuid,uuid,text,text,text,text,text,integer) to adminpoint_user;
create function adminpoint.claim_formapoint_upload(item uuid,sid uuid,hash text) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
begin
 update adminpoint.formapoint_uploads set claimed=true where id=item and user_id=adminpoint.actor() and local_session_id=sid and source_hash=hash and not claimed and expires_at>clock_timestamp() and adminpoint.formapoint_admin_allowed(project_id);
 if not found then raise exception 'Upload already claimed or unavailable' using errcode='55000';end if;
end $$;
revoke all on function adminpoint.claim_formapoint_upload(uuid,uuid,text) from public;
grant execute on function adminpoint.claim_formapoint_upload(uuid,uuid,text) to adminpoint_user;
-- When pg_cron is already installed, schedule cleanup without enabling a new extension/service.
do $cleanup$ begin
 if exists(select 1 from pg_extension where extname='pg_cron') then
  if not exists(select 1 from cron.job where jobname='adminova-formapoint-temporary-uploads') then
   perform cron.schedule('adminova-formapoint-temporary-uploads','*/10 * * * *','select adminpoint.cleanup_formapoint_uploads()');
  end if;
 end if;
end $cleanup$;
