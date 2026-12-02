import {z} from 'zod';
import {withTenant} from '@/lib/server/tenant';
import {fpHash} from '@/lib/server/integrations/formapoint-context';
import {fullContext,readBridgeBody,executeBridge,bridgeFailure,bridgeJson} from '@/lib/server/integrations/formapoint-bridge';
import {FpError} from '@/lib/server/integrations/formapoint-client';
export const dynamic='force-dynamic';export const maxDuration=300;
type Context={params:Promise<{projectId:string;uploadId:string}>};
export async function POST(request:Request,context:Context){
 try{
  const params=await context.params,ctx=await fullContext(request,params.projectId),id=z.string().uuid().parse(params.uploadId);
  const upload=await withTenant(ctx.id,async tx=>{const [row]=await tx`select * from adminpoint.formapoint_uploads where id=${id} and project_id=${ctx.project} and local_session_id=${ctx.sid} and source_hash=${fpHash(ctx.registryToken)}`;return row;});
  if(!upload||upload.claimed)throw new FpError(409,'Prijenos je istekao, obrađen ili nije dostupan.');
  const partValue=new URL(request.url).searchParams.get('part');
  if(partValue!==null){
   const part=z.coerce.number().int().min(0).max(7).parse(partValue),data=await readBridgeBody(request,3*1024*1024);
   const expected=Math.min(3*1024*1024,Number(upload.size_bytes)-part*3*1024*1024);if(data.length!==expected||expected<=0)throw new FpError(400,'Neispravna veličina dijela.');
   await withTenant(ctx.id,async tx=>{const [existing]=await tx`select data from adminpoint.formapoint_upload_parts where upload_id=${id} and part=${part}`;if(existing){if(!Buffer.from(existing.data).equals(Buffer.from(data)))throw new FpError(409,'Dio je već zaprimljen s drugim sadržajem.');return;}await tx`insert into adminpoint.formapoint_upload_parts(upload_id,part,data) values(${id},${part},${Buffer.from(data)})`;});
   return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
  }
  const parts=await withTenant(ctx.id,tx=>tx`select part,data from adminpoint.formapoint_upload_parts where upload_id=${id} order by part`);
  if(parts.length!==Math.ceil(Number(upload.size_bytes)/(3*1024*1024))||parts.some((p,i)=>p.part!==i))throw new FpError(409,'Nisu zaprimljeni svi dijelovi.');
  const bytes=Buffer.concat(parts.map(p=>Buffer.from(p.data)));if(bytes.length!==Number(upload.size_bytes))throw new FpError(409,'Veličina prijenosa ne odgovara.');
  await withTenant(ctx.id,tx=>tx`select adminpoint.claim_formapoint_upload(${id},${ctx.sid},${fpHash(ctx.registryToken)})`);
  try{const headers=new Headers(request.headers);headers.set('Content-Type',upload.content_type);const forwarded=new Request(request.url,{method:upload.method,headers});return await executeBridge(ctx,forwarded,upload.target,upload.path,upload.method,bytes);}
  finally{await withTenant(ctx.id,tx=>tx`delete from adminpoint.formapoint_uploads where id=${id}`);}
 }catch(error){return bridgeFailure(error);}
}
export async function DELETE(request:Request,context:Context){try{const params=await context.params,ctx=await fullContext(request,params.projectId),id=z.string().uuid().parse(params.uploadId);await withTenant(ctx.id,tx=>tx`delete from adminpoint.formapoint_uploads where id=${id} and project_id=${ctx.project} and local_session_id=${ctx.sid}`);return bridgeJson({ok:true});}catch(error){return bridgeFailure(error);}}
