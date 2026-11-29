-- Existing metadata is not proof of a successfully uploaded object.
alter table adminpoint.documents add column upload_state text not null default 'pending'
 check(upload_state in ('pending','available'));
create function adminpoint.keep_document_identity() returns trigger language plpgsql set search_path=pg_catalog as $$
begin
 if (new.organization_id,new.project_id,new.storage_key,new.filename,new.mime_type,new.size_bytes)
 is distinct from (old.organization_id,old.project_id,old.storage_key,old.filename,old.mime_type,old.size_bytes) then
  raise exception 'Identitet i svojstva datoteke su nepromjenjivi.' using errcode='23514';
 end if;
 return new;
end $$;
revoke all on function adminpoint.keep_document_identity() from public;
create trigger immutable_document_identity before update on adminpoint.documents for each row execute function adminpoint.keep_document_identity();
