-- User explicitly requested every business module now for the existing FormaPoint project.
-- Other projects retain their own activation choices. Source bindings are unchanged:
-- modules without a FormaPoint binding use independent native project records.
insert into adminpoint.enabled_modules(organization_id,project_id,module_code,enabled)
select p.organization_id,p.id,m.code,true
from adminpoint.projects p cross join adminpoint.modules m
where p.id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and p.mode='adapter'
 and m.status='available'
on conflict(project_id,module_code) do update set enabled=true;
