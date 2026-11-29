-- Only infrastructure. Business tenancy and Auth belong to phases 2–3.
create table adminpoint_meta.installation (
 id boolean primary key default true check (id),
 created_at timestamptz not null default now(),
 application text not null check (application = 'adminpoint-360')
);
insert into adminpoint_meta.installation (application) values ('adminpoint-360');
alter table adminpoint_meta.installation enable row level security;
revoke all on schema adminpoint_meta from public;
revoke all on all tables in schema adminpoint_meta from public;
