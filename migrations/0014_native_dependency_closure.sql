-- Bring the already mapped FormaPoint project to a valid dependency closure.
-- Does not enable arbitrary modules in other organizations.
with recursive dependencies(code) as (
 select module_code from adminpoint.enabled_modules where project_id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and enabled
 union
 select unnest(m.dependencies) from dependencies d join adminpoint.modules m on m.code=d.code
)
insert into adminpoint.enabled_modules(organization_id,project_id,module_code,enabled)
select p.organization_id,p.id,d.code,true from adminpoint.projects p cross join dependencies d join adminpoint.modules m on m.code=d.code and m.status='available'
where p.id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and p.mode='adapter'
on conflict(project_id,module_code) do update set enabled=true;
