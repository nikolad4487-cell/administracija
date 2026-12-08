import 'server-only';
import {z} from 'zod';
import {moduleContext,businessFailure,businessJson} from '../business/records';
import {boundedJson} from '../request-json';
import {fullContext,adminAudit,type FullContext} from './formapoint-bridge';
import {sourceGuard} from './source-context';
import {connectionStillEnabled} from './project-connection';
import {fpRegistry} from './formapoint-context';
import {sealConnection,openConnection} from './connection-crypto';
import {FormapointClient,FpError} from './formapoint-client';
const maximum=50*1024*1024;
const command=z.discriminatedUnion('action',[
 z.object({action:z.literal('start'),name:z.string().min(1).max(1024),size:z.number().int().min(1).max(maximum),title:z.string().trim().min(3).max(150),description:z.string().trim().min(10).max(10000)}).strict(),
 z.object({action:z.enum(['complete','cancel']),ticket:z.string().min(10).max(8000)}).strict()
]);
const capability=z.object({uploadId:z.uuid(),path:z.string().regex(/^[a-f0-9-]{36}(\.[a-z0-9]{1,16})?$/),token:z.string().min(1).max(10000),endpoint:z.literal('https://heseilggogbtmqeuwlku.storage.supabase.co/storage/v1/upload/resumable/sign')});
const ticketSchema=z.object({uploadId:z.uuid(),connectionId:z.uuid(),remoteUser:z.uuid(),size:z.number().int().min(1).max(maximum),expires:z.number().int()});
const aad=(ctx:FullContext)=>'adminova:portfolio:'+ctx.project+':'+ctx.id+':'+ctx.sid;
async function contentContext(request:Request,project:string){const ctx=await moduleContext(request,project,'content',!['GET','HEAD'].includes(request.method));if(!ctx.project.canWrite)throw new FpError(404,'Nemate pravo prijenosa u Portfolio.');return ctx;}
async function current(ctx:FullContext,request:Request){
 await sourceGuard(ctx,request);await contentContext(request,ctx.project);
 if(!await connectionStillEnabled(ctx,ctx.connectionId)||!await fpRegistry(ctx,ctx.registryToken))throw new FpError(403,'Projektna veza više nije dostupna.');
}
async function readiness(client:FormapointClient,token:string){return z.object({portfolio_resumable:z.boolean().optional(),portfolio_max_bytes:z.number().int().min(0).optional()}).parse(await client.portfolio(token,{action:'health'}));}
export async function portfolioUploads(request:Request,project:string){
 try{
  const local=await contentContext(request,project);
  if(local.project.provider!=='formapoint')throw new FpError(404,'Portfolio prijenos nije dostupan za ovaj izvor.');
  const reading=['GET','HEAD'].includes(request.method),body=reading?null:command.parse(await boundedJson(request,65536)),ctx=await fullContext(request,project),client=new FormapointClient();
  if(!body){const health=await readiness(client,ctx.sourceToken);await current(ctx,request);const ready=!!health.portfolio_resumable&&!!health.portfolio_max_bytes;return businessJson({ready,maxBytes:ready?Math.min(maximum,health.portfolio_max_bytes!):0,legacyMaxBytes:20*1024*1024});}
  await adminAudit(ctx,'POST.portfolio_upload.started');
  if(body.action==='start'){
   const health=await readiness(client,ctx.sourceToken);
   if(!health.portfolio_resumable||!health.portfolio_max_bytes||health.portfolio_max_bytes<body.size)return businessJson({error:'Prijenosi Portfolija do 50 MB čekaju aktivaciju FormaPoint nadogradnje.',code:'portfolio_upgrade_required'},503);
   const cap=capability.parse(await client.portfolio(ctx.sourceToken,{action:'portfolio-upload-start',name:body.name,size:body.size,title:body.title,description:body.description}));
   try{await current(ctx,request);}catch(error){await client.portfolio(ctx.sourceToken,{action:'portfolio-upload-cancel',upload_id:cap.uploadId}).catch(()=>{});throw error;}
   const ticket=sealConnection({uploadId:cap.uploadId,connectionId:ctx.connectionId,remoteUser:ctx.registry.remote_user_id,size:body.size,expires:Date.now()+2*60*60*1000},aad(ctx));
   await adminAudit(ctx,'POST.portfolio_upload.succeeded');
   return businessJson({path:cap.path,token:cap.token,endpoint:cap.endpoint,ticket});
  }
  let ticket:z.infer<typeof ticketSchema>;
  try{ticket=ticketSchema.parse(openConnection(body.ticket,aad(ctx)));}catch{throw new FpError(403,'Prijenos ne pripada ovoj prijavi i projektu.');}
  if(ticket.expires<=Date.now()||ticket.connectionId!==ctx.connectionId||ticket.remoteUser!==ctx.registry.remote_user_id)throw new FpError(403,'Odobrenje prijenosa je isteklo ili je veza promijenjena.');
  const result=await client.portfolio(ctx.sourceToken,{action:body.action==='complete'?'portfolio-upload-complete':'portfolio-upload-cancel',upload_id:ticket.uploadId});
  await current(ctx,request);await adminAudit(ctx,'POST.portfolio_upload.succeeded');
  return businessJson(body.action==='complete'?z.object({ok:z.literal(true),id:z.uuid()}).parse(result):{ok:true});
 }catch(error){return businessFailure(error);}
}

