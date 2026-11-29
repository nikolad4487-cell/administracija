-- Append-only audit records. No payloads, credentials or business content.
create function adminpoint.record_change() returns trigger language plpgsql security definer set search_path=pg_catalog,adminpoint as $$
declare item record;
begin
 if TG_OP='DELETE' then item:=old; else item:=new; end if;
 insert into adminpoint.audit_logs(organization_id,project_id,actor_id,action)
 values(item.organization_id,item.project_id,adminpoint.actor(),TG_TABLE_NAME || '.' || lower(TG_OP));
 if TG_OP='DELETE' then return old; else return new; end if;
end $$;
revoke all on function adminpoint.record_change() from public;
create trigger audit_settings after insert or update or delete on adminpoint.settings for each row execute function adminpoint.record_change();
create trigger audit_documents after insert or update or delete on adminpoint.documents for each row execute function adminpoint.record_change();
create trigger audit_memberships after insert or update or delete on adminpoint.memberships for each row execute function adminpoint.record_change();
create trigger audit_roles after insert or update or delete on adminpoint.role_permissions for each row execute function adminpoint.record_change();
create trigger audit_modules after insert or update or delete on adminpoint.enabled_modules for each row execute function adminpoint.record_change();
create trigger audit_domains after insert or update or delete on adminpoint.domains for each row execute function adminpoint.record_change();
