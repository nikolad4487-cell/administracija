import {FormapointClient} from '@/lib/server/integrations/formapoint-client';
import {z} from 'zod';
import {fpContext} from '@/lib/server/integrations/formapoint-context';
import {withTenant} from '@/lib/server/tenant';
import {configureConnection,savedConnection} from '@/lib/server/integrations/project-connection';
import {connectionKeyReady} from '@/lib/server/integrations/connection-crypto';
import {boundedJson} from '@/lib/server/request-json';
import {businessJson,businessFailure} from '@/lib/server/business/records';
export const dynamic='force-dynamic';
type Context={params:Promise<{projectId:string}>};
export async function GET(request:Request,context:Context){try{const ctx=await fpContext(request,z.uuid().parse((await context.params).projectId));const [row]=await withTenant(ctx.id,tx=>tx`select provider,enabled,connected_at,updated_at from adminpoint.project_connections where project_id=${ctx.project}`);return businessJson({connection:row||null,keyReady:connectionKeyReady()});}catch(e){return businessFailure(e);}}
export async function POST(request:Request,context:Context){try{const ctx=await fpContext(request,z.uuid().parse((await context.params).projectId),true);const body=z.discriminatedUnion('action',[z.object({action:z.literal('configure'),email:z.email().max(254),password:z.string().min(1).max(1024),consent:z.literal(true)}).strict(),z.object({action:z.literal('disconnect')}).strict(),z.object({action:z.literal('verify')}).strict()]).parse(await boundedJson(request));
 if(body.action==='configure')return businessJson(await configureConnection(ctx,body.email,body.password));
 if(body.action==='verify'){const saved=await savedConnection(ctx);if(saved&&await new FormapointClient().administrator(saved.token)!==saved.remoteUser)return businessJson({error:'Identitet izvora se ne podudara.'},403);return businessJson({connected:!!saved});}
 await withTenant(ctx.id,async tx=>{await tx`update adminpoint.project_connections set enabled=false where project_id=${ctx.project}`;});return businessJson({ok:true});
 }catch(e){return businessFailure(e);}}
