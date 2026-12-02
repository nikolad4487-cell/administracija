-- Configuring a connection remains project-manager-only; using a module follows its read/write grant.
create function adminpoint.source_data_allowed(project uuid) returns boolean language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select exists(select 1 from adminpoint.projects p join adminpoint.integrations i on i.project_id=p.id and i.organization_id=p.organization_id join adminpoint.enabled_modules e on e.project_id=p.id and e.module_code='formapoint' and e.enabled
 where p.id=project and p.mode='adapter' and i.adapter='formapoint' and i.enabled and i.configuration->>'source_origin'='https://heseilggogbtmqeuwlku.supabase.co' and i.configuration->>'read_only'='false' and i.configuration->>'access_mode'='administration' and adminpoint.allowed(p.organization_id,p.id,'project.read'))
$$;
create function adminpoint.source_connection_readable(project uuid) returns boolean language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select adminpoint.source_data_allowed(project) and exists(select 1 from adminpoint.business_providers b where b.project_id=project and b.provider='formapoint' and adminpoint.business_allowed(b.organization_id,b.project_id,b.module_code))
$$;
revoke all on function adminpoint.source_data_allowed(uuid),adminpoint.source_connection_readable(uuid) from public;
grant execute on function adminpoint.source_data_allowed(uuid),adminpoint.source_connection_readable(uuid) to adminpoint_user;
drop policy own_connection on adminpoint.project_connections;
create policy read_connection on adminpoint.project_connections for select to adminpoint_user using(adminpoint.formapoint_admin_allowed(project_id) or adminpoint.source_connection_readable(project_id));
create policy create_connection on adminpoint.project_connections for insert to adminpoint_user with check(adminpoint.formapoint_admin_allowed(project_id));
create policy update_connection on adminpoint.project_connections for update to adminpoint_user using(adminpoint.formapoint_admin_allowed(project_id)) with check(adminpoint.formapoint_admin_allowed(project_id));
create function adminpoint.refresh_project_connection(project uuid,connection uuid,expected integer,encrypted text) returns setof adminpoint.project_connections language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
begin
 if not(adminpoint.formapoint_admin_allowed(project) or adminpoint.source_connection_readable(project)) or encrypted!~'^v1\.' then raise exception 'Connection unavailable' using errcode='42501';end if;
 return query update adminpoint.project_connections set ciphertext=encrypted where id=connection and project_id=project and enabled and revision=expected returning *;
 if not found then raise exception 'Connection changed' using errcode='55000';end if;
end $$;
revoke all on function adminpoint.refresh_project_connection(uuid,uuid,integer,text) from public;
grant execute on function adminpoint.refresh_project_connection(uuid,uuid,integer,text) to adminpoint_user;
drop policy own on adminpoint.formapoint_sessions;
create policy own on adminpoint.formapoint_sessions for select to adminpoint_user using(user_id=adminpoint.actor() and (adminpoint.formapoint_allowed(project_id) or adminpoint.source_connection_readable(project_id)));
create or replace function adminpoint.ensure_formapoint_transport(project uuid,sid uuid,hash text,remote uuid,expires timestamptz) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare org uuid;
begin
 if not(adminpoint.formapoint_admin_allowed(project) or adminpoint.source_connection_readable(project)) or not exists(select 1 from adminpoint.project_connections c where c.project_id=project and c.enabled and c.remote_user_id=remote) or expires<=clock_timestamp() or expires>clock_timestamp()+interval '1 hour' then raise exception 'Connection unavailable' using errcode='42501';end if;
 select organization_id into org from adminpoint.projects where id=project;
 insert into adminpoint.formapoint_sessions(token_hash,organization_id,project_id,user_id,local_session_id,remote_user_id,expires_at) values(hash,org,project,adminpoint.actor(),sid,remote,expires)
 on conflict(token_hash) do update set expires_at=excluded.expires_at where formapoint_sessions.project_id=project and formapoint_sessions.user_id=adminpoint.actor() and formapoint_sessions.local_session_id=sid and formapoint_sessions.remote_user_id=remote and formapoint_sessions.revoked_at is null;
 if not found then raise exception 'Session identity conflict' using errcode='42501';end if;
end $$;
create or replace function adminpoint.record_formapoint_admin_event(project uuid,operation text) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare org uuid;
begin
 if not(adminpoint.formapoint_admin_allowed(project) or adminpoint.source_connection_readable(project)) then raise exception 'Administration unavailable' using errcode='42501';end if;
 if operation !~ '^(GET|HEAD|POST|PATCH|PUT|DELETE)\.[a-z_]+\.(started|succeeded|failed)$' or length(operation)>100 then raise exception 'Invalid audit operation' using errcode='22023';end if;
 select organization_id into org from adminpoint.projects where id=project;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(org,project,adminpoint.actor(),'formapoint.admin.'||operation);
end $$;
drop policy own on adminpoint.formapoint_uploads;
create policy own on adminpoint.formapoint_uploads for all to adminpoint_user using(user_id=adminpoint.actor() and expires_at>clock_timestamp() and (adminpoint.formapoint_admin_allowed(project_id) or adminpoint.source_connection_readable(project_id))) with check(user_id=adminpoint.actor() and expires_at<=clock_timestamp()+interval '10 minutes' and expires_at>clock_timestamp() and (adminpoint.formapoint_admin_allowed(project_id) or adminpoint.source_connection_readable(project_id)));
create or replace function adminpoint.begin_formapoint_upload(project uuid,sid uuid,hash text,p_target text,p_path text,p_method text,p_type text,p_size integer) returns uuid language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare result uuid;module text;
begin
 perform pg_advisory_xact_lock(360008);perform adminpoint.cleanup_formapoint_uploads();
 module=case when p_path='/functions/v1/upload' then 'orders' when p_path='/functions/v1/admin-tools' then 'content' when p_path like '/storage/v1/object/%promotion-images/%' then 'promotions' when p_path like '/storage/v1/object/%payment-%' then 'payments' else null end;
 if not adminpoint.formapoint_admin_allowed(project) and (not adminpoint.source_connection_readable(project) or not exists(select 1 from adminpoint.business_providers b where b.project_id=project and b.module_code=module and adminpoint.business_allowed(b.organization_id,b.project_id,b.module_code,true))) then raise exception 'Upload module unavailable' using errcode='42501';end if;
 if not exists(select 1 from adminpoint.formapoint_sessions where project_id=project and user_id=adminpoint.actor() and local_session_id=sid and token_hash=hash and revoked_at is null and expires_at>clock_timestamp()) then raise exception 'Session unavailable' using errcode='42501';end if;
 if p_target<>'supabase' or p_path !~ '^/(functions/v1/(upload|admin-tools)|storage/v1/object/)' then raise exception 'Upload target invalid' using errcode='22023';end if;
 if(select coalesce(sum(size_bytes),0)from adminpoint.formapoint_uploads)+p_size>67108864 then raise exception 'Temporary upload capacity reached' using errcode='54000';end if;
 insert into adminpoint.formapoint_uploads(project_id,user_id,local_session_id,source_hash,target,path,method,content_type,size_bytes)values(project,adminpoint.actor(),sid,hash,p_target,p_path,p_method,p_type,p_size) returning id into result;return result;
end $$;
create or replace function adminpoint.claim_formapoint_upload(item uuid,sid uuid,hash text) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
begin
 update adminpoint.formapoint_uploads set claimed=true where id=item and user_id=adminpoint.actor() and local_session_id=sid and source_hash=hash and not claimed and expires_at>clock_timestamp() and (adminpoint.formapoint_admin_allowed(project_id) or adminpoint.source_connection_readable(project_id));
 if not found then raise exception 'Upload already claimed or unavailable' using errcode='55000';end if;
end $$;
