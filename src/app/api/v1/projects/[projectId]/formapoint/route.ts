import {cookies} from 'next/headers';
import {NextResponse} from 'next/server';
import {z} from 'zod';
import {withTenant} from '@/lib/server/tenant';
import {boundedJson,InputError} from '@/lib/server/request-json';
import {FormapointClient,FpError} from '@/lib/server/integrations/formapoint-client';
import {fpQuery,fpLogin,fpResources} from '@/lib/server/integrations/formapoint-policy';
import {fpContext,fpGuard,fpCookie,fpCookieOptions,fpHash,fpRegistry,fpEvent} from '@/lib/server/integrations/formapoint-context';
export const dynamic='force-dynamic';
type Context={params:Promise<{projectId:string}>};
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
const failure=(error:unknown)=>error instanceof InputError||error instanceof FpError?json({error:error.message},error.status):json({error:'Povezivanje s FormaPointom trenutačno nije dostupno.'},503);
const projectId=async(context:Context)=>{const parsed=z.string().uuid().safeParse((await context.params).projectId);if(!parsed.success)throw new FpError(400,'Neispravan projekt.');return parsed.data;};
const resources=()=>Object.entries(fpResources).map(([code,item])=>({code,title:item.title}));
export async function GET(request:Request,context:Context){
 try{
  const project=await projectId(context),ctx=await fpContext(request,project),token=(await cookies()).get(fpCookie(project))?.value;
  const query=new URL(request.url).searchParams,kind=query.get('resource');
  const administrationEnabled=await withTenant(ctx.id,async tx=>{const [m]=await tx`select adminpoint.formapoint_admin_allowed(${project}) as ok`;return m.ok;});
  const registered=token?await fpRegistry(ctx,token):null;
  if(!registered){if(kind)throw new FpError(401,'Prijavite se administratorskim računom FormaPointa.');return json({connected:false,administrationEnabled,resources:resources()});}
  const client=new FormapointClient();
  if(await client.administrator(token!)!==registered.remote_user_id)throw new FpError(403,'Identitet izvora se ne podudara.');
  if(!kind){await fpGuard(ctx,request);await fpEvent(ctx,'verify');return json({connected:true,administrationEnabled,expiresAt:registered.expires_at,resources:resources()});}
  const parsed=fpQuery.safeParse({resource:kind,offset:query.get('offset')||0});if(!parsed.success)throw new FpError(400,'Nepodržan prikaz ili stranica.');
  const event='read_'+parsed.data.resource;await fpEvent(ctx,event+'_started');
  try{const result=await client.read(token!,parsed.data.resource,parsed.data.offset);await fpGuard(ctx,request);if(!await fpRegistry(ctx,token!))throw new FpError(401,'Sesija povezivanja je opozvana.');await fpEvent(ctx,event+'_succeeded');return json(result);}
  catch(error){try{await fpEvent(ctx,event+'_failed');}catch{}throw error;}
 }catch(error){return failure(error);}
}
export async function POST(request:Request,context:Context){
 try{
  const project=await projectId(context),ctx=await fpContext(request,project,true),body=await boundedJson(request),client=new FormapointClient();
  if(z.object({action:z.literal('disconnect')}).strict().safeParse(body).success){
   const token=(await cookies()).get(fpCookie(project))?.value,registered=token?await fpRegistry(ctx,token):null;
   await withTenant(ctx.id,tx=>tx`select adminpoint.revoke_formapoint_session(${project},${ctx.sid})`);
   let providerConfirmed=true;if(token&&registered)try{providerConfirmed=await client.disconnect(token);}catch{providerConfirmed=false;}
   const r=json({ok:true,providerConfirmed});r.cookies.set(fpCookie(project),'',{...fpCookieOptions,maxAge:0});return r;
  }
  const parsed=fpLogin.safeParse(body);if(!parsed.success)throw new FpError(400,'Unesite FormaPoint e-mail i lozinku.');
  const session=await client.connect(parsed.data.email,parsed.data.password);let registered=false;
  try{
   await fpGuard(ctx,request);
   const expires=new Date(Date.now()+session.seconds*1000-1000);
   await withTenant(ctx.id,async tx=>{await tx`select adminpoint.revoke_formapoint_session(${project},${ctx.sid})`;await tx`select adminpoint.register_formapoint_session(${project},${ctx.sid},${fpHash(session.token)},${session.userId},${expires})`;});registered=true;
   const r=json({ok:true});r.cookies.set(fpCookie(project),session.token,{...fpCookieOptions,maxAge:Math.max(session.seconds-1,1)});return r;
  }finally{if(!registered)try{await client.disconnect(session.token);}catch{}}
 }catch(error){return failure(error);}
}
