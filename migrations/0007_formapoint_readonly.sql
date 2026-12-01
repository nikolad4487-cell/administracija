-- Per-user, per-local-session, per-project remote session registry. Stores hashes, never provider tokens/passwords.
create table adminpoint.formapoint_sessions(
 token_hash text primary key check(token_hash ~ '^[0-9a-f]{64}$'),
 organization_id uuid not null,project_id uuid not null,user_id uuid not null references adminpoint.profiles,
 local_session_id uuid not null,remote_user_id uuid not null,
 created_at timestamptz not null default now(),expires_at timestamptz not null,revoked_at timestamptz,
 check(expires_at>created_at and expires_at<=created_at+interval '1 hour'),
 foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id)
);
alter table adminpoint.formapoint_sessions enable row level security;
grant select on adminpoint.formapoint_sessions to adminpoint_user;
create function adminpoint.formapoint_allowed(project uuid) returns boolean language sql stable security definer set search_path=pg_catalog,adminpoint as $$
 select exists(select 1 from adminpoint.projects p
 join adminpoint.enabled_modules e on e.project_id=p.id and e.organization_id=p.organization_id and e.module_code='formapoint' and e.enabled
 join adminpoint.integrations i on i.project_id=p.id and i.organization_id=p.organization_id and i.adapter='formapoint' and i.enabled
 where p.id=project and p.mode='adapter' and i.configuration->>'source_origin'='https://heseilggogbtmqeuwlku.supabase.co'
 and i.configuration->>'read_only'='true' and adminpoint.allowed(p.organization_id,p.id,'project.read') and adminpoint.allowed(p.organization_id,p.id,'project.manage'))
$$;
revoke all on function adminpoint.formapoint_allowed(uuid) from public;
grant execute on function adminpoint.formapoint_allowed(uuid) to adminpoint_user;
create policy own on adminpoint.formapoint_sessions for select to adminpoint_user using(user_id=adminpoint.actor() and adminpoint.formapoint_allowed(project_id));
create function adminpoint.record_formapoint_event(project uuid, event text) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare org uuid;
begin
 if not adminpoint.formapoint_allowed(project) then raise exception 'Integration unavailable' using errcode='42501';end if;
 if event not in ('connect','disconnect','verify') and event !~ '^read_(services|categories|packages|orders|quotes|payments|promotions|users|support|inquiries|pages|portfolio|newsletter|seo|audit)_(started|succeeded|failed)$' then raise exception 'Invalid event' using errcode='22023';end if;
 select organization_id into org from adminpoint.projects where id=project;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(org,project,adminpoint.actor(),'formapoint.'||event);
end $$;
revoke all on function adminpoint.record_formapoint_event(uuid,text) from public;
grant execute on function adminpoint.record_formapoint_event(uuid,text) to adminpoint_user;
create function adminpoint.register_formapoint_session(project uuid, local_session uuid, hash text, remote_user uuid, expires timestamptz) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare org uuid;
begin
 if not adminpoint.formapoint_allowed(project) then raise exception 'Integration unavailable' using errcode='42501';end if;
 select organization_id into org from adminpoint.projects where id=project;
 insert into adminpoint.formapoint_sessions(token_hash,organization_id,project_id,user_id,local_session_id,remote_user_id,expires_at) values(hash,org,project,adminpoint.actor(),local_session,remote_user,expires);
 perform adminpoint.record_formapoint_event(project,'connect');
end $$;
revoke all on function adminpoint.register_formapoint_session(uuid,uuid,text,uuid,timestamptz) from public;
grant execute on function adminpoint.register_formapoint_session(uuid,uuid,text,uuid,timestamptz) to adminpoint_user;
create function adminpoint.revoke_formapoint_session(project uuid, local_session uuid) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
begin
 if not adminpoint.formapoint_allowed(project) then raise exception 'Integration unavailable' using errcode='42501';end if;
 update adminpoint.formapoint_sessions set revoked_at=clock_timestamp() where project_id=project and user_id=adminpoint.actor() and local_session_id=local_session and revoked_at is null;
 perform adminpoint.record_formapoint_event(project,'disconnect');
end $$;
revoke all on function adminpoint.revoke_formapoint_session(uuid,uuid) from public;
grant execute on function adminpoint.revoke_formapoint_session(uuid,uuid) to adminpoint_user;
update adminpoint.modules set name='FormaPoint — samo čitanje',description='Prikaz podataka postojećeg FormaPointa uz zasebnu administratorsku prijavu. Bez poslovnih mutacija.',status='available',version='0.1.0' where code='formapoint';
create function adminpoint.guard_formapoint_activation() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
begin
 if new.module_code='formapoint' and new.enabled and not exists(select 1 from adminpoint.projects p join adminpoint.integrations i on i.project_id=p.id and i.organization_id=p.organization_id where p.id=new.project_id and p.mode='adapter' and i.adapter='formapoint' and i.enabled and i.configuration->>'source_origin'='https://heseilggogbtmqeuwlku.supabase.co' and i.configuration->>'read_only'='true') then
  raise exception 'FormaPoint binding missing' using errcode='22023';
 end if;return new;
end $$;
revoke all on function adminpoint.guard_formapoint_activation() from public;
create trigger guard_formapoint_activation before insert or update on adminpoint.enabled_modules for each row execute function adminpoint.guard_formapoint_activation();
