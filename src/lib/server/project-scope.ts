import 'server-only';
import type postgres from 'postgres';
import { normalizeHostname } from './domains';
// Host is the HTTP authority; deployment adapters may use localhost internally.
// Client-supplied forwarding headers and project IDs never select the trusted hostname.
export function requestScope(request:Request) {
 let hostname:string;
 try {
  const url=new URL(request.url),authority=request.headers.get('host')||url.host;
  if(/[\s/@\\?#]/.test(authority))throw new Error();
  hostname=normalizeHostname(new URL(`${url.protocol}//${authority}`).hostname);
 }catch{throw Object.assign(new Error('Invalid request domain'),{code:'DOMAIN_HOST_INVALID'});}
 try {
  const central=(process.env.CENTRAL_APP_HOSTS||'').split(',').map(s=>s.trim()).filter(Boolean).map(normalizeHostname).includes(hostname);
  return {hostname,central};
 }catch{throw Object.assign(new Error('Invalid central domain configuration'),{code:'DOMAIN_CONFIGURATION_INVALID'});}
}
export async function scopedProjects(tx:postgres.TransactionSql,request:Request,id?:string) {
 const {hostname,central}=requestScope(request);
 return await tx`select p.id,p.organization_id,p.name,p.description,p.business_type,p.mode,p.currency,p.language,p.timezone from adminpoint.projects p
 where (${id??null}::uuid is null or p.id=${id??null}::uuid)
 and (${central} or exists(select 1 from adminpoint.domains d where d.project_id=p.id and d.organization_id=p.organization_id and d.hostname=${hostname} and d.active and d.verified_at is not null))
 order by p.name,p.id limit 100`;
}
export async function scopedProject(tx:postgres.TransactionSql,request:Request,id:string) {
 const [project]=await scopedProjects(tx,request,id);return project;
}

// Deliberately public branding only: verified host + active project, never business data.
// This query uses the operator connection because no user identity exists before login.
export async function publicLoginBranding(tx:postgres.TransactionSql,hostname:string) {
 const host=normalizeHostname(hostname);
 const [project]=await tx`select p.name,p.login_branding from adminpoint.projects p join adminpoint.domains d on d.project_id=p.id and d.organization_id=p.organization_id where d.hostname=${host} and d.active and d.verified_at is not null and p.status='active' limit 1`;
 return project;
}
