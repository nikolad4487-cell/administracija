// Compatibility status endpoint. Business operations now use native modules and the project connection.
import {z} from 'zod';
import {withTenant} from '@/lib/server/tenant';
import {fpContext} from '@/lib/server/integrations/formapoint-context';
import {bridgeJson,bridgeFailure} from '@/lib/server/integrations/formapoint-bridge';
export const dynamic='force-dynamic';
type Context={params:Promise<{projectId:string}>};
export async function GET(request:Request,context:Context){try{
 const project=z.uuid().parse((await context.params).projectId),ctx=await fpContext(request,project);
 if(new URL(request.url).searchParams.has('resource'))return bridgeJson({error:'Poslovni podaci sada su dostupni kroz module odabranog projekta.'},410);
 const [row]=await withTenant(ctx.id,tx=>tx`select enabled,connected_at from adminpoint.project_connections where project_id=${project}`);
 return bridgeJson({configured:!!row?.enabled,mode:'project',connectedAt:row?.connected_at||null});
 }catch(error){return bridgeFailure(error);}}
export async function POST(request:Request,context:Context){try{await fpContext(request,z.uuid().parse((await context.params).projectId),true);return bridgeJson({error:'Osobno povezivanje zamijenjeno je projektnim povezivanjem u postavkama AdmiNove.'},410);}catch(error){return bridgeFailure(error);}}
