-- Minimal SQL contract fixture for policy tests, NOT a replacement Supabase service.
-- Only loaded inside a rolled-back transaction on a loopback *_test database.
create schema auth;
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
create schema storage;
do $$begin
 if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
 if not exists(select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
end$$;
create table storage.buckets(id text primary key,name text not null,public boolean not null,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text not null references storage.buckets,name text not null,unique(bucket_id,name));
alter table storage.objects enable row level security;
grant usage on schema storage,auth to authenticated,anon;
grant select,insert,update,delete on storage.objects to authenticated,anon;
grant select on storage.buckets to authenticated,anon;
-- Deliberately permissive existing policy, to check restrictive guards.
create policy existing_broad_policy on storage.objects for all to public using(true) with check(true);
