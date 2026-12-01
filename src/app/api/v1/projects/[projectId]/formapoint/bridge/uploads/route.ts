import {z} from 'zod';
import {boundedJson} from '@/lib/server/request-json';
import {withTenant} from '@/lib/server/tenant';
import {fpHash} from '@/lib/server/integrations/formapoint-context';
import {fullContext,bridgeFailure,bridgeJson} from '@/lib/server/integrations/formapoint-bridge';
import {chunkable} from '@/lib/server/integrations/formapoint-bridge-policy';
import {FpError} from '@/lib/server/integrations/formapoint-client';
export const dynamic='force-dynamic';
export async function POST(request:Request,context:{params:Promise<{projectId:string}>}){
 try{const ctx=await fullContext(request,(await context.params).projectId),data=z.object({target:z.literal('supabase'),path:z.string().max(999),method:z.enum(['POST','PUT']),contentType:z.string().min(1).max(299).refine(v=>!/[\r\n]/.test(v)),length:z.number().int().min(1).max(22*1024*1024)}).strict().parse(await boundedJson(request));if(data.path.startsWith('/functions/')&&!data.contentType.toLowerCase().startsWith('multipart/form-data;'))throw new FpError(400,'Za ovu funkciju podržan je samo prijenos datoteke.');if(!chunkable(data.target,data.path,data.method))throw new FpError(400,'Ovaj zahtjev ne podržava prijenos u dijelovima.');const id=await withTenant(ctx.id,async tx=>{const [row]=await tx`select adminpoint.begin_formapoint_upload(${ctx.project},${ctx.sid},${fpHash(ctx.sourceToken)},${data.target},${data.path},${data.method},${data.contentType},${data.length}) as id`;return row.id;});return bridgeJson({id},201);}catch(error){return bridgeFailure(error);}
}
