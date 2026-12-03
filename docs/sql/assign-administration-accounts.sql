-- Run only in the AdmiNova Supabase SQL Editor as operator, after migration 0025.
-- Does not create Auth users, change passwords, or alter FormaPoint/WebmailHR.
do $accounts$
declare system_account_id uuid; organization_account_id uuid; org uuid; matches integer;
begin
 select organization_id into org from adminpoint.projects where id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and name='FormaPoint';
 if org is null then raise exception 'Nije pronaden AdmiNova projekt FormaPoint.';end if;
 select count(*),min(id::text)::uuid into matches,system_account_id from auth.users where lower(email)='admin@adminova.online' and email_confirmed_at is not null;
 if matches<>1 then raise exception 'U AdmiNova Authentication kreirajte i potvrdite admin@adminova.online pa ponovno pokrenite cijelu skriptu.';end if;
 select count(*),min(id::text)::uuid into matches,organization_account_id from auth.users where lower(email)='admin@formapoint.online' and email_confirmed_at is not null;
 if matches<>1 then raise exception 'U AdmiNova Authentication potreban je jedan potvrden admin@formapoint.online.';end if;
 if exists(select 1 from adminpoint.profiles where id in(system_account_id,organization_account_id) and blocked) then raise exception 'Administratorski racun je blokiran; potrebna je zasebna provjera.';end if;
 insert into adminpoint.profiles(id,display_name) values(system_account_id,'Administrator sustava'),(organization_account_id,'Administrator organizacije FormaPoint') on conflict(id) do nothing;
 insert into adminpoint.administrators(user_id,organization_id) values(system_account_id,null) on conflict(user_id) where organization_id is null do update set active=true;
 insert into adminpoint.administrators(user_id,organization_id) values(organization_account_id,org) on conflict(user_id,organization_id) where organization_id is not null do update set active=true;
 -- An organization administrator must not retain an accidental global grant.
 update adminpoint.administrators set active=false where user_id=organization_account_id and (organization_id is null or organization_id<>org);
 -- Mailbox-only identities lose all AdmiNova access, including old sessions.
 update adminpoint.profiles set blocked=true,sessions_revoked_before=clock_timestamp() where id in(select id from auth.users where lower(email)='info@formapoint.online');
 update adminpoint.administrators set active=false where user_id in(select id from auth.users where lower(email)='info@formapoint.online');
 update adminpoint.memberships set active=false where user_id in(select id from auth.users where lower(email)='info@formapoint.online');
 update adminpoint.auth_sessions set revoked_at=clock_timestamp() where revoked_at is null and user_id in(select id from auth.users where lower(email)='info@formapoint.online');
end $accounts$;
