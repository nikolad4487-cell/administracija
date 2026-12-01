-- AdmiNova SQL Editor only, as postgres. Existing AdmiNova Auth account must already exist and be confirmed.
-- This script never runs in the FormaPoint database and never creates an Auth user or sends an invitation.
do $setup$
declare owner_id uuid; matches integer; org uuid:='a60612dc-8a3c-4cd7-8270-a9b519943ca1'; project uuid:='cba6b7cd-5090-4576-9f4e-0400c388c6da'; manager uuid:='fbb10f69-e756-40fb-a624-c9d1c450444b';
begin
 select count(*) into matches from auth.users where lower(email)='admin@formapoint.online' and email_confirmed_at is not null;
 if matches<>1 then raise exception 'Potreban je tocan jedan potvrden AdmiNova Auth racun admin@formapoint.online.';end if;
 select id into owner_id from auth.users where lower(email)='admin@formapoint.online' and email_confirmed_at is not null;
 if owner_id is null then raise exception 'U AdmiNova Supabase Auth najprije kreirajte/potvrdite admin@formapoint.online. FormaPoint korisnik nije automatski AdmiNova korisnik.';end if;
 if exists(select 1 from adminpoint.profiles where id=owner_id and blocked) then raise exception 'Odabrani AdmiNova racun je blokiran.';end if;
 if exists(select 1 from adminpoint.projects where id=project and (organization_id<>org or name<>'FormaPoint' or mode<>'adapter')) then raise exception 'Postojeci projekt ne odgovara pripremljenom adapteru.';end if;
 if exists(select 1 from adminpoint.memberships where project_id=project and active and user_id<>owner_id) then raise exception 'Postojeci projekt ima drugog clana; potrebna je zasebna provjera vlasnika.';end if;
 if exists(select 1 from adminpoint.organizations where id=org and name<>'FormaPoint') then raise exception 'Postojeca organizacija ne odgovara adapteru.';end if;
 if exists(select 1 from adminpoint.roles where id=manager and (organization_id<>org or project_id<>project)) then raise exception 'Postojeca uloga ne odgovara projektu.';end if;
 insert into adminpoint.profiles(id,display_name) values(owner_id,'FormaPoint administrator') on conflict(id) do nothing;
 insert into adminpoint.organizations(id,name) values(org,'FormaPoint') on conflict(id) do nothing;
 insert into adminpoint.projects(id,organization_id,name,description,mode,business_type) values(project,org,'FormaPoint','Zaseban pristup postojecem FormaPoint sustavu, samo za citanje.','adapter','web_application') on conflict(id) do nothing;
 insert into adminpoint.roles(id,organization_id,project_id,name) values(manager,org,project,'FormaPoint administrator — povezivanje') on conflict(id) do nothing;
 insert into adminpoint.role_permissions(organization_id,project_id,role_id,permission) select org,project,manager,code from adminpoint.permissions where code in ('project.read','project.manage','audit.read') on conflict do nothing;
 insert into adminpoint.memberships(organization_id,project_id,user_id,role_id,active) values(org,project,owner_id,manager,true) on conflict(project_id,user_id) do update set role_id=excluded.role_id,active=true;
 if not exists(select 1 from adminpoint.integrations where project_id=project and adapter='formapoint') then
  insert into adminpoint.integrations(organization_id,project_id,adapter,enabled,configuration) values(org,project,'formapoint',true,'{"source_origin":"https://heseilggogbtmqeuwlku.supabase.co","read_only":true}');
 elsif not exists(select 1 from adminpoint.integrations where project_id=project and adapter='formapoint' and enabled and configuration->>'source_origin'='https://heseilggogbtmqeuwlku.supabase.co' and configuration->>'read_only'='true') then
  raise exception 'Postojeca integracija zahtijeva zasebnu provjeru.';
 end if;
 insert into adminpoint.enabled_modules(organization_id,project_id,module_code,enabled) values(org,project,'formapoint',true) on conflict(project_id,module_code) do update set enabled=true;
end $setup$;
