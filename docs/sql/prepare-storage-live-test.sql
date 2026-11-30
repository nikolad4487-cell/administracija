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
 if not exists(select 1 from auth.users where id='58f32a0b-f52a-4b36-8602-6b040632b29a' and email_confirmed_at is not null) then
  raise exception 'Testni korisnik A ne postoji ili e-mail nije potvrden.';
 end if;
 insert into adminpoint.profiles(id,display_name) values('58f32a0b-f52a-4b36-8602-6b040632b29a','Storage test A') on conflict(id) do nothing;
 if exists(select 1 from adminpoint.profiles where id='58f32a0b-f52a-4b36-8602-6b040632b29a' and blocked) then
  raise exception 'Testni korisnik A je blokiran; necemo mijenjati taj status.';
 end if;
 insert into adminpoint.organizations(id,name) values('0e940df0-3c9a-5a43-8d2e-c5ce835f4458','AdminPoint Storage TEST A') on conflict(id) do nothing;
 insert into adminpoint.projects(id,organization_id,name,description)
 values('6b4455d2-78e6-5a69-a167-e50beaa45f55','0e940df0-3c9a-5a43-8d2e-c5ce835f4458','Storage TEST A','Synthetic fixture storage-live-v1') on conflict(id) do nothing;
 if not exists(select 1 from adminpoint.organizations where id='0e940df0-3c9a-5a43-8d2e-c5ce835f4458' and name='AdminPoint Storage TEST A')
 or not exists(select 1 from adminpoint.projects where id='6b4455d2-78e6-5a69-a167-e50beaa45f55' and organization_id='0e940df0-3c9a-5a43-8d2e-c5ce835f4458' and name='Storage TEST A' and description='Synthetic fixture storage-live-v1' and status='active') then
  raise exception 'Kolizija testnih identifikatora A; postojeci podaci nisu prepisani.';
 end if;
 insert into adminpoint.roles(id,organization_id,project_id,name) values('abb30015-aeb1-50b8-aa8c-d96a269a9de7','0e940df0-3c9a-5a43-8d2e-c5ce835f4458','6b4455d2-78e6-5a69-a167-e50beaa45f55','Storage test operator') on conflict do nothing;
 if not exists(select 1 from adminpoint.roles where id='abb30015-aeb1-50b8-aa8c-d96a269a9de7' and organization_id='0e940df0-3c9a-5a43-8d2e-c5ce835f4458' and project_id='6b4455d2-78e6-5a69-a167-e50beaa45f55' and name='Storage test operator') then
  raise exception 'Postojeca testna uloga A se razlikuje.';
 end if;
 insert into adminpoint.role_permissions(organization_id,project_id,role_id,permission)
 select '0e940df0-3c9a-5a43-8d2e-c5ce835f4458','6b4455d2-78e6-5a69-a167-e50beaa45f55','abb30015-aeb1-50b8-aa8c-d96a269a9de7',code from adminpoint.permissions where code in ('project.read','documents.read','documents.write') on conflict do nothing;
 insert into adminpoint.memberships(organization_id,project_id,user_id,role_id)
 values('0e940df0-3c9a-5a43-8d2e-c5ce835f4458','6b4455d2-78e6-5a69-a167-e50beaa45f55','58f32a0b-f52a-4b36-8602-6b040632b29a','abb30015-aeb1-50b8-aa8c-d96a269a9de7') on conflict do nothing;
 if not exists(select 1 from adminpoint.memberships where organization_id='0e940df0-3c9a-5a43-8d2e-c5ce835f4458' and project_id='6b4455d2-78e6-5a69-a167-e50beaa45f55' and user_id='58f32a0b-f52a-4b36-8602-6b040632b29a' and role_id='abb30015-aeb1-50b8-aa8c-d96a269a9de7' and active) then
  raise exception 'Postojece testno clanstvo A se razlikuje.';
 end if;
 insert into adminpoint.modules(code,name) values('documents','Dokumentacija') on conflict do nothing;
 insert into adminpoint.enabled_modules(organization_id,project_id,module_code,enabled)
 values('0e940df0-3c9a-5a43-8d2e-c5ce835f4458','6b4455d2-78e6-5a69-a167-e50beaa45f55','documents',true) on conflict do nothing;
 if not exists(select 1 from adminpoint.enabled_modules where organization_id='0e940df0-3c9a-5a43-8d2e-c5ce835f4458' and project_id='6b4455d2-78e6-5a69-a167-e50beaa45f55' and module_code='documents' and enabled=true) then
  raise exception 'Postojeca aktivacija testnog modula A se razlikuje.';
 end if;
 insert into adminpoint.documents(id,organization_id,project_id,storage_key,filename,mime_type,size_bytes)
 values('b4793490-d781-54c4-80b1-d1c675e2337c','0e940df0-3c9a-5a43-8d2e-c5ce835f4458','6b4455d2-78e6-5a69-a167-e50beaa45f55','a5666bbb-4c27-54d6-9847-a149b6eb4c07','storage-test-A.txt','text/plain',39) on conflict do nothing;
 if not exists(select 1 from adminpoint.documents where id='b4793490-d781-54c4-80b1-d1c675e2337c' and organization_id='0e940df0-3c9a-5a43-8d2e-c5ce835f4458' and project_id='6b4455d2-78e6-5a69-a167-e50beaa45f55' and storage_key='a5666bbb-4c27-54d6-9847-a149b6eb4c07' and filename='storage-test-A.txt' and mime_type='text/plain' and size_bytes=39 and upload_state='pending') then
  raise exception 'Postojeci testni dokument A se razlikuje.';
 end if;

 -- Synthetic organization B. These are supplied User UIDs, not credentials.
 if not exists(select 1 from auth.users where id='cb394f21-79f0-409a-b3eb-c93ad8abcd8b' and email_confirmed_at is not null) then
  raise exception 'Testni korisnik B ne postoji ili e-mail nije potvrden.';
 end if;
 insert into adminpoint.profiles(id,display_name) values('cb394f21-79f0-409a-b3eb-c93ad8abcd8b','Storage test B') on conflict(id) do nothing;
 if exists(select 1 from adminpoint.profiles where id='cb394f21-79f0-409a-b3eb-c93ad8abcd8b' and blocked) then
  raise exception 'Testni korisnik B je blokiran; necemo mijenjati taj status.';
 end if;
 insert into adminpoint.organizations(id,name) values('2acfa6fd-6923-523a-a9d5-178b6121e84a','AdminPoint Storage TEST B') on conflict(id) do nothing;
 insert into adminpoint.projects(id,organization_id,name,description)
 values('768898db-0e03-5992-a98e-1cc09982b1a1','2acfa6fd-6923-523a-a9d5-178b6121e84a','Storage TEST B','Synthetic fixture storage-live-v1') on conflict(id) do nothing;
 if not exists(select 1 from adminpoint.organizations where id='2acfa6fd-6923-523a-a9d5-178b6121e84a' and name='AdminPoint Storage TEST B')
 or not exists(select 1 from adminpoint.projects where id='768898db-0e03-5992-a98e-1cc09982b1a1' and organization_id='2acfa6fd-6923-523a-a9d5-178b6121e84a' and name='Storage TEST B' and description='Synthetic fixture storage-live-v1' and status='active') then
  raise exception 'Kolizija testnih identifikatora B; postojeci podaci nisu prepisani.';
 end if;
 insert into adminpoint.roles(id,organization_id,project_id,name) values('80c69838-e179-5c06-8c03-995893a7c44f','2acfa6fd-6923-523a-a9d5-178b6121e84a','768898db-0e03-5992-a98e-1cc09982b1a1','Storage test operator') on conflict do nothing;
 if not exists(select 1 from adminpoint.roles where id='80c69838-e179-5c06-8c03-995893a7c44f' and organization_id='2acfa6fd-6923-523a-a9d5-178b6121e84a' and project_id='768898db-0e03-5992-a98e-1cc09982b1a1' and name='Storage test operator') then
  raise exception 'Postojeca testna uloga B se razlikuje.';
 end if;
 insert into adminpoint.role_permissions(organization_id,project_id,role_id,permission)
 select '2acfa6fd-6923-523a-a9d5-178b6121e84a','768898db-0e03-5992-a98e-1cc09982b1a1','80c69838-e179-5c06-8c03-995893a7c44f',code from adminpoint.permissions where code in ('project.read','documents.read','documents.write') on conflict do nothing;
 insert into adminpoint.memberships(organization_id,project_id,user_id,role_id)
 values('2acfa6fd-6923-523a-a9d5-178b6121e84a','768898db-0e03-5992-a98e-1cc09982b1a1','cb394f21-79f0-409a-b3eb-c93ad8abcd8b','80c69838-e179-5c06-8c03-995893a7c44f') on conflict do nothing;
 if not exists(select 1 from adminpoint.memberships where organization_id='2acfa6fd-6923-523a-a9d5-178b6121e84a' and project_id='768898db-0e03-5992-a98e-1cc09982b1a1' and user_id='cb394f21-79f0-409a-b3eb-c93ad8abcd8b' and role_id='80c69838-e179-5c06-8c03-995893a7c44f' and active) then
  raise exception 'Postojece testno clanstvo B se razlikuje.';
 end if;
 insert into adminpoint.modules(code,name) values('documents','Dokumentacija') on conflict do nothing;
 insert into adminpoint.enabled_modules(organization_id,project_id,module_code,enabled)
 values('2acfa6fd-6923-523a-a9d5-178b6121e84a','768898db-0e03-5992-a98e-1cc09982b1a1','documents',false) on conflict do nothing;
 if not exists(select 1 from adminpoint.enabled_modules where organization_id='2acfa6fd-6923-523a-a9d5-178b6121e84a' and project_id='768898db-0e03-5992-a98e-1cc09982b1a1' and module_code='documents' and enabled=false) then
  raise exception 'Postojeca aktivacija testnog modula B se razlikuje.';
 end if;
 insert into adminpoint.documents(id,organization_id,project_id,storage_key,filename,mime_type,size_bytes)
 values('5fc8bcac-42aa-59a7-804a-53c087c55e1b','2acfa6fd-6923-523a-a9d5-178b6121e84a','768898db-0e03-5992-a98e-1cc09982b1a1','bdc94de9-7c2e-537a-adf1-1907a93a66ae','storage-test-B.txt','text/plain',39) on conflict do nothing;
 if not exists(select 1 from adminpoint.documents where id='5fc8bcac-42aa-59a7-804a-53c087c55e1b' and organization_id='2acfa6fd-6923-523a-a9d5-178b6121e84a' and project_id='768898db-0e03-5992-a98e-1cc09982b1a1' and storage_key='bdc94de9-7c2e-537a-adf1-1907a93a66ae' and filename='storage-test-B.txt' and mime_type='text/plain' and size_bytes=39 and upload_state='pending') then
  raise exception 'Postojeci testni dokument B se razlikuje.';
 end if;
end $fixtures$;
commit;
-- Expected two rows: A enabled, B disabled. No passwords or tokens returned.
select p.name as project, m.user_id, e.enabled as documents_enabled
from adminpoint.projects p
join adminpoint.memberships m on m.project_id=p.id
join adminpoint.enabled_modules e on e.project_id=p.id and e.module_code='documents'
where p.id in ('6b4455d2-78e6-5a69-a167-e50beaa45f55','768898db-0e03-5992-a98e-1cc09982b1a1') order by p.name;
