import 'server-only';
import type postgres from 'postgres';
import { normalizeHostname } from './domains';
export async function scopedProject(tx:postgres.TransactionSql,request:Request,id:string) {
 const hostname=normalizeHostname(new URL(request.url).hostname);
 const central=(process.env.CENTRAL_APP_HOSTS||'').split(',').filter(Boolean).map(normalizeHostname).includes(hostname);
 const [project]=await tx`select p.id,p.organization_id from adminpoint.projects p where p.id=${id} and (${central} or exists(select 1 from adminpoint.domains d where d.project_id=p.id and d.organization_id=p.organization_id and d.hostname=${hostname} and d.active and d.verified_at is not null))`;
 return project;
}
