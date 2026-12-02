-- One delegated source connection per project. Refresh/access credentials are AES-GCM ciphertext.
create table adminpoint.project_connections(
 id uuid primary key default gen_random_uuid(),organization_id uuid not null,project_id uuid not null unique,
 provider text not null check(provider='formapoint'),source_origin text not null check(source_origin='https://heseilggogbtmqeuwlku.supabase.co'),
 remote_user_id uuid not null,ciphertext text not null check(length(ciphertext) between 40 and 30000),
 enabled boolean not null default true,revision integer not null default 1,configured_by uuid not null references adminpoint.profiles,
 connected_at timestamptz not null default clock_timestamp(),updated_at timestamptz not null default clock_timestamp(),
 foreign key(organization_id,project_id) references adminpoint.projects(organization_id,id)
);
create unique index one_source_project on adminpoint.project_connections(provider,source_origin) where enabled;
alter table adminpoint.project_connections enable row level security;
grant select,insert,update on adminpoint.project_connections to adminpoint_user;
create policy own_connection on adminpoint.project_connections for all to adminpoint_user using(adminpoint.formapoint_admin_allowed(project_id)) with check(adminpoint.formapoint_admin_allowed(project_id));
create function adminpoint.guard_project_connection() returns trigger language plpgsql set search_path=pg_catalog,adminpoint as $$
begin
 if tg_op='UPDATE' then
  if(new.id,new.organization_id,new.project_id,new.provider,new.source_origin) is distinct from(old.id,old.organization_id,old.project_id,old.provider,old.source_origin) then raise exception 'Connection scope immutable' using errcode='23514';end if;
  new.revision=old.revision+1;
 else new.configured_by=adminpoint.actor();new.revision=1;end if;
 new.updated_at=clock_timestamp();return new;
end $$;
create trigger project_connection_guard before insert or update on adminpoint.project_connections for each row execute function adminpoint.guard_project_connection();
-- Explicitly map the already configured FormaPoint project to native modules, never all projects.
insert into adminpoint.business_providers(organization_id,project_id,module_code,provider)
select p.organization_id,p.id,m.code,'formapoint' from adminpoint.projects p join adminpoint.integrations i on i.project_id=p.id and i.organization_id=p.organization_id and i.adapter='formapoint' and i.enabled cross join adminpoint.modules m
where p.id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and p.mode='adapter' and i.configuration->>'access_mode'='administration'
and m.code in('dashboard','clients','catalog','orders','invoices','payments','communications','support','promotions','content','newsletter','seo','branding','settings','access','audit','analytics')
on conflict(project_id,module_code) do nothing;

insert into adminpoint.enabled_modules(organization_id,project_id,module_code,enabled) select organization_id,project_id,module_code,true from adminpoint.business_providers where project_id='cba6b7cd-5090-4576-9f4e-0400c388c6da' on conflict(project_id,module_code) do update set enabled=true;

create function adminpoint.ensure_formapoint_transport(project uuid,sid uuid,hash text,remote uuid,expires timestamptz) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare org uuid;
begin
 if not adminpoint.formapoint_admin_allowed(project) or not exists(select 1 from adminpoint.project_connections c where c.project_id=project and c.enabled and c.remote_user_id=remote) or expires<=clock_timestamp() or expires>clock_timestamp()+interval '1 hour' then raise exception 'Connection unavailable' using errcode='42501';end if;
 select organization_id into org from adminpoint.projects where id=project;
 insert into adminpoint.formapoint_sessions(token_hash,organization_id,project_id,user_id,local_session_id,remote_user_id,expires_at) values(hash,org,project,adminpoint.actor(),sid,remote,expires)
 on conflict(token_hash) do update set expires_at=excluded.expires_at where formapoint_sessions.project_id=project and formapoint_sessions.user_id=adminpoint.actor() and formapoint_sessions.local_session_id=sid and formapoint_sessions.remote_user_id=remote and formapoint_sessions.revoked_at is null;
 if not found then raise exception 'Session identity conflict' using errcode='42501';end if;
end $$;
revoke all on function adminpoint.ensure_formapoint_transport(uuid,uuid,text,uuid,timestamptz) from public;
grant execute on function adminpoint.ensure_formapoint_transport(uuid,uuid,text,uuid,timestamptz) to adminpoint_user;
