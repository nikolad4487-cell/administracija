import { authenticatedUser, withTenant } from '@/lib/server/tenant';
import { scopedProjects } from '@/lib/server/project-scope';
import { databaseFailure } from '@/lib/server/health';
import { logError } from '@/lib/server/logger';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
 const requestId=crypto.randomUUID();
 const headers={ 'Cache-Control': 'no-store' };
 try {
  const user=await authenticatedUser(request);
  if(!user) return Response.json({error:'Potrebna je prijava.',requestId},{status:401,headers});
  const projects=await withTenant(user, async tx=> await scopedProjects(tx,request));
  return Response.json({projects,requestId},{headers});
 } catch(error) { logError('projects_request_failed',requestId);return Response.json({error:'Usluga trenutačno nije dostupna.',reason:databaseFailure(error),requestId},{status:503,headers}); }
}
