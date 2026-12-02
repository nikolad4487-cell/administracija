import 'server-only';
import {cookies} from 'next/headers';
import {z} from 'zod';
import {withTenant} from '../tenant';
import {InputError} from '../request-json';
import {fpContext,fpGuard,fpCookie,fpRegistry} from './formapoint-context';
import {FormapointClient,FpError} from './formapoint-client';
import config from './formapoint-public.json';
import {bridgeOperation,FP_SOURCE,sanitizeBridgeUser} from './formapoint-bridge-policy';
export const bridgeJson=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
export function bridgeFailure(error:unknown){
 if(error instanceof FpError)return bridgeJson({error:error.message},error.status);
 if(error instanceof InputError)return bridgeJson({error:error.message},error.status);
 if(error instanceof z.ZodError)return bridgeJson({error:'Neispravan zahtjev.'},400);
 if(error&&typeof error==='object'&&'code'in error&&['22023','23514','55000'].includes(String(error.code)))return bridgeJson({error:'Zahtjev je neispravan, istekao ili je već obrađen.'},409);
 if(error&&typeof error==='object'&&'code'in error&&error.code==='54000')return bridgeJson({error:'Privremeni prijenos trenutačno je popunjen. Pokušajte kasnije.'},429);
 return bridgeJson({error:'FormaPoint nije potvrdio izvršenje. Provjerite stanje prije ponavljanja.'},503);
}
export async function fullContext(request:Request,project:string){
 if(!z.string().uuid().safeParse(project).success)throw new FpError(400,'Neispravan projekt.');
 // This gateway is cookie-only; the browser SDK's opaque compatibility marker is stripped by its bridge.
 if(request.headers.has('authorization'))throw new FpError(401,'Gateway koristi osobnu AdmiNova sesiju.');
 const ctx=await fpContext(request,project,!['GET','HEAD'].includes(request.method));
 const allowed=await withTenant(ctx.id,async tx=>{await tx`select adminpoint.cleanup_formapoint_uploads()`;const [p]=await tx`select adminpoint.formapoint_admin_allowed(${project}) as allowed`;return p.allowed;});
 if(!allowed)throw new FpError(403,'Puna administracija nije omogućena za ovaj projekt.');
 const sourceToken=(await cookies()).get(fpCookie(project))?.value;if(!sourceToken)throw new FpError(401,'Ponovno povežite FormaPoint.');
 const registry=await fpRegistry(ctx,sourceToken);if(!registry)throw new FpError(401,'Sesija povezivanja je istekla ili opozvana.');
 const client=new FormapointClient();if(await client.administrator(sourceToken)!==registry.remote_user_id)throw new FpError(403,'Source identitet ne odgovara povezivanju.');
 return {...ctx,sourceToken,registry};
}
export type FullContext=Awaited<ReturnType<typeof fullContext>>;
export async function adminAudit(ctx:FullContext,operation:string){await withTenant(ctx.id,tx=>tx`select adminpoint.record_formapoint_admin_event(${ctx.project},${operation})`);}
export async function bridgeUser(token:string){
 const r=await fetch(new URL('/auth/v1/user',FP_SOURCE),{headers:{apikey:config.publishableKey,authorization:'Bearer '+token},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw new FpError(401,'Source sesija više nije važeća.');
 return sanitizeBridgeUser(await r.json());
}
export async function executeBridge(ctx:FullContext,request:Request,target:string,path:string,method:string,body?:Uint8Array){
 const op=bridgeOperation(target,path,method),headers=new Headers({apikey:config.publishableKey,authorization:'Bearer '+ctx.sourceToken});
 for(const name of ['content-type','accept','prefer','range','range-unit','x-upsert','x-client-info']){const value=request.headers.get(name);if(value)headers.set(name,value);}
 if(target==='site'){headers.delete('apikey');headers.set('origin',op.url.pathname==='/api/webmail-sync'?'https://www.formapoint.online':'https://admin.formapoint.online');}
 let label=op.url.pathname.split('/').filter(Boolean).at(-1)?.replaceAll('-','_')||'request';
 if(op.url.pathname.startsWith('/storage/'))label='storage';
 if(!/^[a-z_]+$/.test(label))label='request';
 const audit=method+'.'+label;
 await adminAudit(ctx,audit+'.started');
 try{
  // SDK downloads use a short signed capability, avoiding a large proxied response.
  if(target==='supabase'&&method==='GET'&&/^\/storage\/v1\/object\/(?:authenticated\/)?(payment-barcodes)\//.test(op.url.pathname)){
   const suffix=op.url.pathname.replace('/storage/v1/object/','').replace(/^authenticated\//,'');
   const signed=await fetch(FP_SOURCE+'/storage/v1/object/sign/'+suffix,{method:'POST',headers:{apikey:config.publishableKey,authorization:'Bearer '+ctx.sourceToken,'Content-Type':'application/json'},body:'{"expiresIn":60}',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});
   if(!signed.ok)throw new FpError(503,'Preuzimanje nije potvrđeno.');
   const data=z.object({signedURL:z.string()}).parse(await signed.json());const url=new URL('/storage/v1'+data.signedURL,FP_SOURCE);if(url.origin!==FP_SOURCE||!url.pathname.startsWith('/storage/v1/object/sign/'))throw new FpError(503,'Neispravna poveznica.');
   await fpGuard(ctx,request);await adminAudit(ctx,audit+'.succeeded');return new Response(null,{status:307,headers:{Location:url.toString(),'Cache-Control':'no-store'}});
  }
  if(op.url.pathname==='/auth/v1/user'&&method==='PUT'){
   let value:unknown;try{value=JSON.parse(new TextDecoder().decode(body));}catch{throw new FpError(400,'Neispravan zahtjev.');}
   const valid=z.object({password:z.string().min(8).max(512),current_password:z.string().min(1).max(512).optional()}).strict().safeParse(value);if(!valid.success)throw new FpError(400,'Provjerite lozinku.');
  }
  const r=await fetch(op.url,{method,headers,body:body as BodyInit|undefined,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(270000)});
  await fpGuard(ctx,request);if(!await fpRegistry(ctx,ctx.sourceToken))throw new FpError(401,'Povezivanje je opozvano.');
  await adminAudit(ctx,audit+(r.ok?'.succeeded':'.failed'));
  if(op.url.pathname==='/auth/v1/user'&&r.ok){return bridgeJson(await bridgeUser(ctx.sourceToken));}
  const responseHeaders=new Headers({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  for(const name of ['content-type','content-range','accept-ranges','content-disposition']){const value=r.headers.get(name);if(value)responseHeaders.set(name,value);}
  // Provider Set-Cookie/Authorization headers are never sent to the browser.
  return new Response(r.body,{status:r.status,headers:responseHeaders});
 }catch(error){try{await adminAudit(ctx,audit+'.failed');}catch{}throw error;}
}
export async function readBridgeBody(request:Request,max=4*1024*1024){
 const reader=request.body?.getReader();if(!reader)return new Uint8Array();const parts:Uint8Array[]=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw new FpError(413,'Za veći dokument upotrijebite prijenos u dijelovima.');}parts.push(value);}}finally{reader.releaseLock();}
 const result=new Uint8Array(size);let offset=0;for(const value of parts){result.set(value,offset);offset+=value.length;}return result;
}
