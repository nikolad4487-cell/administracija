-- A business alert can be read only while its underlying record is still accessible.
drop policy own_alert on adminpoint.business_alerts;
create policy own_alert on adminpoint.business_alerts for select to adminpoint_user using(
 recipient_id=adminpoint.actor() and adminpoint.allowed(organization_id,project_id,'project.read')
 and exists(select 1 from adminpoint.business_records r where r.project_id=business_alerts.project_id and r.id=record_id and not r.archived)
);
grant update(read_at) on adminpoint.business_alerts to adminpoint_user;
create policy mark_own_alert on adminpoint.business_alerts for update to adminpoint_user using(
 recipient_id=adminpoint.actor() and adminpoint.allowed(organization_id,project_id,'project.read')
 and exists(select 1 from adminpoint.business_records r where r.project_id=business_alerts.project_id and r.id=record_id and not r.archived)
) with check(recipient_id=adminpoint.actor() and adminpoint.allowed(organization_id,project_id,'project.read'));
grant update(read_at) on adminpoint.notifications to adminpoint_user;
create policy mark_own_notification on adminpoint.notifications for update to adminpoint_user using(
 recipient_id=adminpoint.actor() and adminpoint.allowed(organization_id,project_id,'project.read')
) with check(recipient_id=adminpoint.actor() and adminpoint.allowed(organization_id,project_id,'project.read'));
