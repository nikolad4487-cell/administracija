import { authenticatedUser, withTenant } from '@/lib/server/tenant';
import { normalizeHostname } from '@/lib/server/domains';
import { logError } from '@/lib/server/logger';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
 const requestId=crypto.randomUUID();
 const headers={ 'Cache-Control': 'no-store' };
 try {
  const user=await authenticatedUser(request);
  if(!user) return Response.json({error:'Potrebna je prijava.',requestId},{status:401,headers});
  const host=normalizeHostname(new URL(request.url).hostname);
  const central=(process.env.CENTRAL_APP_HOSTS||'').split(',').filter(Boolean).map(normalizeHostname).includes(host);
  const projects=await withTenant(user, async tx=> {
   if(central) return await tx`select id,organization_id,name,description,business_type,mode,currency,language,timezone from adminpoint.projects order by name,id limit 100`;
   return await tx`select p.id,p.organization_id,p.name,p.description,p.business_type,p.mode,p.currency,p.language,p.timezone from adminpoint.projects p join adminpoint.domains d on d.project_id=p.id and d.organization_id=p.organization_id where d.hostname=${host} and d.active and d.verified_at is not null order by p.id limit 1`;
  });
  return Response.json({projects,requestId},{headers});
 } catch { logError('projects_request_failed',requestId);return Response.json({error:'Usluga trenutačno nije dostupna.',requestId},{status:503,headers}); }
}
