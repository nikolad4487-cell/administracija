-- DEVELOPMENT ONLY: synthetic fixtures for the two user-provided Auth accounts.
-- No passwords, no invitations, no changes to Auth accounts or existing business rows.
-- Whole-file execution in SQL Editor as postgres. Transactional, repeatable, no resets.
begin;
select pg_advisory_xact_lock(360001);
do $fixtures$
begin
 if not exists(select 1 from storage.buckets where id='adminpoint-documents' and not public) then
  raise exception 'Najprije primijenite privatnu Storage nadogradnju.';
 end if;

 -- Synthetic organization A. These are supplied User UIDs, not credentials.
 if not exists(select 1 from auth.users where id='b620e56c-d045-4ea9-a0c5-5d40783ee527' and email_confirmed_at is not null) then
  raise exception 'Testni korisnik A ne postoji ili e-mail nije potvrden.';
 end if;
 insert into adminpoint.profiles(id,display_name) values('b620e56c-d045-4ea9-a0c5-5d40783ee527','Storage test A') on conflict(id) do nothing;
 if exists(select 1 from adminpoint.profiles where id='b620e56c-d045-4ea9-a0c5-5d40783ee527' and blocked) then
  raise exception 'Testni korisnik A je blokiran; necemo mijenjati taj status.';
 end if;
 insert into adminpoint.organizations(id,name) values('a7d2d31f-63ed-58c4-9ba0-f41f2d033821','AdminPoint Storage TEST A') on conflict(id) do nothing;
 insert into adminpoint.projects(id,organization_id,name,description)
 values('bed277bc-24ef-5b20-bf62-5b0ce5e32c38','a7d2d31f-63ed-58c4-9ba0-f41f2d033821','Storage TEST A','Synthetic fixture storage-live-v2') on conflict(id) do nothing;
 if not exists(select 1 from adminpoint.organizations where id='a7d2d31f-63ed-58c4-9ba0-f41f2d033821' and name='AdminPoint Storage TEST A')
 or not exists(select 1 from adminpoint.projects where id='bed277bc-24ef-5b20-bf62-5b0ce5e32c38' and organization_id='a7d2d31f-63ed-58c4-9ba0-f41f2d033821' and name='Storage TEST A' and description='Synthetic fixture storage-live-v2' and status='active') then
  raise exception 'Kolizija testnih identifikatora A; postojeci podaci nisu prepisani.';
 end if;
 insert into adminpoint.roles(id,organization_id,project_id,name) values('0fd7af95-887b-5176-affb-ab6bf25bf7ee','a7d2d31f-63ed-58c4-9ba0-f41f2d033821','bed277bc-24ef-5b20-bf62-5b0ce5e32c38','Storage test operator') on conflict do nothing;
 if not exists(select 1 from adminpoint.roles where id='0fd7af95-887b-5176-affb-ab6bf25bf7ee' and organization_id='a7d2d31f-63ed-58c4-9ba0-f41f2d033821' and project_id='bed277bc-24ef-5b20-bf62-5b0ce5e32c38' and name='Storage test operator') then
  raise exception 'Postojeca testna uloga A se razlikuje.';
 end if;
 insert into adminpoint.role_permissions(organization_id,project_id,role_id,permission)
 select 'a7d2d31f-63ed-58c4-9ba0-f41f2d033821','bed277bc-24ef-5b20-bf62-5b0ce5e32c38','0fd7af95-887b-5176-affb-ab6bf25bf7ee',code from adminpoint.permissions where code in ('project.read','documents.read','documents.write') on conflict do nothing;
 insert into adminpoint.memberships(organization_id,project_id,user_id,role_id)
 values('a7d2d31f-63ed-58c4-9ba0-f41f2d033821','bed277bc-24ef-5b20-bf62-5b0ce5e32c38','b620e56c-d045-4ea9-a0c5-5d40783ee527','0fd7af95-887b-5176-affb-ab6bf25bf7ee') on conflict do nothing;
 if not exists(select 1 from adminpoint.memberships where organization_id='a7d2d31f-63ed-58c4-9ba0-f41f2d033821' and project_id='bed277bc-24ef-5b20-bf62-5b0ce5e32c38' and user_id='b620e56c-d045-4ea9-a0c5-5d40783ee527' and role_id='0fd7af95-887b-5176-affb-ab6bf25bf7ee' and active) then
  raise exception 'Postojece testno clanstvo A se razlikuje.';
 end if;
 insert into adminpoint.modules(code,name) values('documents','Dokumentacija') on conflict do nothing;
 insert into adminpoint.enabled_modules(organization_id,project_id,module_code,enabled)
 values('a7d2d31f-63ed-58c4-9ba0-f41f2d033821','bed277bc-24ef-5b20-bf62-5b0ce5e32c38','documents',true) on conflict do nothing;
 if not exists(select 1 from adminpoint.enabled_modules where organization_id='a7d2d31f-63ed-58c4-9ba0-f41f2d033821' and project_id='bed277bc-24ef-5b20-bf62-5b0ce5e32c38' and module_code='documents' and enabled=true) then
  raise exception 'Postojeca aktivacija testnog modula A se razlikuje.';
 end if;
 insert into adminpoint.documents(id,organization_id,project_id,storage_key,filename,mime_type,size_bytes)
 values('d99d2dfe-11b8-5cc4-abbd-9533422b40d8','a7d2d31f-63ed-58c4-9ba0-f41f2d033821','bed277bc-24ef-5b20-bf62-5b0ce5e32c38','1e995eb0-4d15-5711-b6a7-9ef0acc190ac','storage-test-A.txt','text/plain',39) on conflict do nothing;
 if not exists(select 1 from adminpoint.documents where id='d99d2dfe-11b8-5cc4-abbd-9533422b40d8' and organization_id='a7d2d31f-63ed-58c4-9ba0-f41f2d033821' and project_id='bed277bc-24ef-5b20-bf62-5b0ce5e32c38' and storage_key='1e995eb0-4d15-5711-b6a7-9ef0acc190ac' and filename='storage-test-A.txt' and mime_type='text/plain' and size_bytes=39 and upload_state='pending') then
  raise exception 'Postojeci testni dokument A se razlikuje.';
 end if;

 -- Synthetic organization B. These are supplied User UIDs, not credentials.
 if not exists(select 1 from auth.users where id='7d817a36-5642-453d-92d2-23ee67280e40' and email_confirmed_at is not null) then
  raise exception 'Testni korisnik B ne postoji ili e-mail nije potvrden.';
 end if;
 insert into adminpoint.profiles(id,display_name) values('7d817a36-5642-453d-92d2-23ee67280e40','Storage test B') on conflict(id) do nothing;
 if exists(select 1 from adminpoint.profiles where id='7d817a36-5642-453d-92d2-23ee67280e40' and blocked) then
  raise exception 'Testni korisnik B je blokiran; necemo mijenjati taj status.';
 end if;
 insert into adminpoint.organizations(id,name) values('baa8c6d3-9386-5df2-be85-28d55bb01691','AdminPoint Storage TEST B') on conflict(id) do nothing;
 insert into adminpoint.projects(id,organization_id,name,description)
 values('d20064d8-af93-5aba-b247-7c320d6a4d5c','baa8c6d3-9386-5df2-be85-28d55bb01691','Storage TEST B','Synthetic fixture storage-live-v2') on conflict(id) do nothing;
 if not exists(select 1 from adminpoint.organizations where id='baa8c6d3-9386-5df2-be85-28d55bb01691' and name='AdminPoint Storage TEST B')
 or not exists(select 1 from adminpoint.projects where id='d20064d8-af93-5aba-b247-7c320d6a4d5c' and organization_id='baa8c6d3-9386-5df2-be85-28d55bb01691' and name='Storage TEST B' and description='Synthetic fixture storage-live-v2' and status='active') then
  raise exception 'Kolizija testnih identifikatora B; postojeci podaci nisu prepisani.';
 end if;
 insert into adminpoint.roles(id,organization_id,project_id,name) values('bdc7e652-e910-50af-99e4-fcf4b907b275','baa8c6d3-9386-5df2-be85-28d55bb01691','d20064d8-af93-5aba-b247-7c320d6a4d5c','Storage test operator') on conflict do nothing;
 if not exists(select 1 from adminpoint.roles where id='bdc7e652-e910-50af-99e4-fcf4b907b275' and organization_id='baa8c6d3-9386-5df2-be85-28d55bb01691' and project_id='d20064d8-af93-5aba-b247-7c320d6a4d5c' and name='Storage test operator') then
  raise exception 'Postojeca testna uloga B se razlikuje.';
 end if;
 insert into adminpoint.role_permissions(organization_id,project_id,role_id,permission)
 select 'baa8c6d3-9386-5df2-be85-28d55bb01691','d20064d8-af93-5aba-b247-7c320d6a4d5c','bdc7e652-e910-50af-99e4-fcf4b907b275',code from adminpoint.permissions where code in ('project.read','documents.read','documents.write') on conflict do nothing;
 insert into adminpoint.memberships(organization_id,project_id,user_id,role_id)
 values('baa8c6d3-9386-5df2-be85-28d55bb01691','d20064d8-af93-5aba-b247-7c320d6a4d5c','7d817a36-5642-453d-92d2-23ee67280e40','bdc7e652-e910-50af-99e4-fcf4b907b275') on conflict do nothing;
 if not exists(select 1 from adminpoint.memberships where organization_id='baa8c6d3-9386-5df2-be85-28d55bb01691' and project_id='d20064d8-af93-5aba-b247-7c320d6a4d5c' and user_id='7d817a36-5642-453d-92d2-23ee67280e40' and role_id='bdc7e652-e910-50af-99e4-fcf4b907b275' and active) then
  raise exception 'Postojece testno clanstvo B se razlikuje.';
 end if;
 insert into adminpoint.modules(code,name) values('documents','Dokumentacija') on conflict do nothing;
 insert into adminpoint.enabled_modules(organization_id,project_id,module_code,enabled)
 values('baa8c6d3-9386-5df2-be85-28d55bb01691','d20064d8-af93-5aba-b247-7c320d6a4d5c','documents',false) on conflict do nothing;
 if not exists(select 1 from adminpoint.enabled_modules where organization_id='baa8c6d3-9386-5df2-be85-28d55bb01691' and project_id='d20064d8-af93-5aba-b247-7c320d6a4d5c' and module_code='documents' and enabled=false) then
  raise exception 'Postojeca aktivacija testnog modula B se razlikuje.';
 end if;
 insert into adminpoint.documents(id,organization_id,project_id,storage_key,filename,mime_type,size_bytes)
 values('e52ac380-8193-5c68-b195-8a073d65cf6f','baa8c6d3-9386-5df2-be85-28d55bb01691','d20064d8-af93-5aba-b247-7c320d6a4d5c','35f56ed1-9047-5248-b340-64aa1dd1ff37','storage-test-B.txt','text/plain',39) on conflict do nothing;
 if not exists(select 1 from adminpoint.documents where id='e52ac380-8193-5c68-b195-8a073d65cf6f' and organization_id='baa8c6d3-9386-5df2-be85-28d55bb01691' and project_id='d20064d8-af93-5aba-b247-7c320d6a4d5c' and storage_key='35f56ed1-9047-5248-b340-64aa1dd1ff37' and filename='storage-test-B.txt' and mime_type='text/plain' and size_bytes=39 and upload_state='pending') then
  raise exception 'Postojeci testni dokument B se razlikuje.';
 end if;
end $fixtures$;
commit;
-- Expected two rows: A enabled, B disabled. No passwords or tokens returned.
select p.name as project, m.user_id, e.enabled as documents_enabled
from adminpoint.projects p
join adminpoint.memberships m on m.project_id=p.id
join adminpoint.enabled_modules e on e.project_id=p.id and e.module_code='documents'
where p.id in ('bed277bc-24ef-5b20-bf62-5b0ce5e32c38','d20064d8-af93-5aba-b247-7c320d6a4d5c') order by p.name;
