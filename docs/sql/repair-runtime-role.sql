-- Run in this AdmiNova development project's Supabase SQL Editor as postgres.
-- Allows the operator/login role to SET ROLE adminpoint_user; never disables RLS.
-- No credentials, account changes, data deletion or grants to anon/authenticated.
begin;
do $repair$
begin
 if current_user in ('anon','authenticated','service_role','adminpoint_user') then
  raise exception 'Potreban je operatorski kontekst SQL Editora.';
 end if;
 if not exists(select 1 from pg_roles where rolname='adminpoint_user' and not rolsuper and not rolbypassrls and not rolcanlogin) then
  raise exception 'Nedostaje sigurna adminpoint_user uloga. Najprije provjerite temeljnu instalaciju.';
 end if;
 if current_setting('server_version_num')::int >= 160000 then
  execute format('grant adminpoint_user to %I with set true, inherit false',current_user);
 else
  execute format('grant adminpoint_user to %I',current_user);
 end if;
end $repair$;
select current_user as operator,
 case when current_setting('server_version_num')::int>=160000
 then pg_has_role(current_user,'adminpoint_user','SET')
 else pg_has_role(current_user,'adminpoint_user','MEMBER') end as runtime_role_switch_allowed;
commit;
