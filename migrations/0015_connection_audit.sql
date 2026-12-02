-- Audit follows actual connection row changes; callers never insert arbitrary audit payloads.
create function adminpoint.audit_project_connection() returns trigger language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare operation text;
begin
 operation=case when tg_op='INSERT' then 'configured' when new.connected_at is distinct from old.connected_at then 'configured' when old.enabled and not new.enabled then 'disconnected' when new.ciphertext is distinct from old.ciphertext then 'renewed' else 'updated' end;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action) values(new.organization_id,new.project_id,adminpoint.actor(),'integration.formapoint.'||operation);
 return new;
end $$;
revoke all on function adminpoint.audit_project_connection() from public;
create trigger project_connection_audit after insert or update on adminpoint.project_connections for each row execute function adminpoint.audit_project_connection();
