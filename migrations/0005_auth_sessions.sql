-- Phase 3: self-service profile and app-enforced session revocation.
alter table adminpoint.profiles add column sessions_revoked_before timestamptz not null default 'epoch';
grant insert(id,display_name),update(display_name) on adminpoint.profiles to adminpoint_user;
create policy create_self_profile on adminpoint.profiles for insert to adminpoint_user with check(id=adminpoint.actor() and not blocked);
create policy update_self_profile on adminpoint.profiles for update to adminpoint_user using(id=adminpoint.actor() and not blocked) with check(id=adminpoint.actor() and not blocked);
create table adminpoint.auth_events(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references adminpoint.profiles,
 kind text not null check(kind in ('signed_in','refreshed','signed_out','all_sessions_revoked','password_changed')),
 created_at timestamptz not null default now()
);
alter table adminpoint.auth_events enable row level security;
grant select,insert on adminpoint.auth_events to adminpoint_user;
create policy own_auth_events on adminpoint.auth_events for select to adminpoint_user using(user_id=adminpoint.actor() and exists(select 1 from adminpoint.profiles p where p.id=user_id and not p.blocked));
create policy record_own_auth_event on adminpoint.auth_events for insert to adminpoint_user with check(user_id=adminpoint.actor() and exists(select 1 from adminpoint.profiles p where p.id=user_id and not p.blocked));
create index on adminpoint.auth_events(user_id,created_at desc);
create function adminpoint.revoke_my_sessions() returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
begin
 update adminpoint.profiles set sessions_revoked_before=clock_timestamp() where id=adminpoint.actor() and not blocked;
 if not found then raise exception 'Profile unavailable' using errcode='42501';end if;
 insert into adminpoint.auth_events(user_id,kind) values(adminpoint.actor(),'all_sessions_revoked');
end $$;
revoke all on function adminpoint.revoke_my_sessions() from public;
grant execute on function adminpoint.revoke_my_sessions() to adminpoint_user;
create table adminpoint.auth_sessions(id uuid primary key,user_id uuid not null references adminpoint.profiles,created_at timestamptz not null default now(),revoked_at timestamptz);
alter table adminpoint.auth_sessions enable row level security;
grant select,insert on adminpoint.auth_sessions to adminpoint_user;
create policy own_sessions on adminpoint.auth_sessions for select to adminpoint_user using(user_id=adminpoint.actor());
create policy create_own_session on adminpoint.auth_sessions for insert to adminpoint_user with check(user_id=adminpoint.actor() and revoked_at is null);
create or replace function adminpoint.revoke_my_sessions() returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
begin
 update adminpoint.profiles set sessions_revoked_before=clock_timestamp() where id=adminpoint.actor() and not blocked;
 if not found then raise exception 'Profile unavailable' using errcode='42501';end if;
 update adminpoint.auth_sessions set revoked_at=clock_timestamp() where user_id=adminpoint.actor() and revoked_at is null;
 insert into adminpoint.auth_events(user_id,kind) values(adminpoint.actor(),'all_sessions_revoked');
end $$;
create function adminpoint.revoke_my_session(session_id uuid) returns void language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
begin
 update adminpoint.auth_sessions set revoked_at=clock_timestamp() where id=session_id and user_id=adminpoint.actor() and revoked_at is null;
 insert into adminpoint.auth_events(user_id,kind) select adminpoint.actor(),'signed_out' where exists(select 1 from adminpoint.profiles where id=adminpoint.actor() and not blocked);
end $$;
revoke all on function adminpoint.revoke_my_session(uuid) from public;
grant execute on function adminpoint.revoke_my_session(uuid) to adminpoint_user;
