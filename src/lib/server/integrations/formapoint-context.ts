import 'server-only';
import {createHash} from 'node:crypto';
import {requestIdentity} from '../request-identity';
import {withTenant} from '../tenant';
import {scopedProject} from '../project-scope';
import {sessionAllowed,tokenSessionId} from '../session-policy';
import {FpError} from './formapoint-client';
export const fpHash=(token:string)=>createHash('sha256').update(token).digest('hex');
export const fpCookie=(project:string)=>(process.env.NODE_ENV==='production'?'__Host-':'')+'ap360-formapoint-'+project;
export const fpCookieOptions={path:'/',httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const};
export async function fpContext(request:Request,project:string,mutation=false){
 const current=await requestIdentity(request,mutation);if(!current)throw new FpError(401,'Potrebna je nova AdmiNova prijava.');
 const token=current.authorization.slice(7),sid=tokenSessionId(token);if(!sid)throw new FpError(401,'Potrebna je nova AdmiNova sesija.');
 const ctx={id:current.id,project,sid,token};await fpGuard(ctx,request);return ctx;
}
export async function fpGuard(ctx:{id:string;project:string;sid:string;token:string},request:Request){
 return withTenant(ctx.id,async tx=>{
  const p=await scopedProject(tx,request,ctx.project);if(!p)throw new FpError(404,'Povezivanje nije dostupno za ovaj projekt.');
  const [record]=await tx`select p.sessions_revoked_before,adminpoint.formapoint_allowed(${ctx.project}) as allowed from adminpoint.profiles p where p.id=${ctx.id} and not exists(select 1 from adminpoint.auth_sessions s where s.id=${ctx.sid} and s.user_id=p.id and s.revoked_at is not null)`;
  if(!record?.allowed||!sessionAllowed(ctx.token,record.sessions_revoked_before))throw new FpError(404,'Povezivanje nije dostupno za ovaj projekt.');
  return true;
 });
}
export async function fpRegistry(ctx:{id:string;project:string;sid:string},token:string){
 return withTenant(ctx.id,async tx=>{const [session]=await tx`select remote_user_id,expires_at from adminpoint.formapoint_sessions where token_hash=${fpHash(token)} and user_id=${ctx.id} and project_id=${ctx.project} and local_session_id=${ctx.sid} and revoked_at is null and expires_at>clock_timestamp()`;return session;});
}
export async function fpEvent(ctx:{id:string;project:string},event:string){await withTenant(ctx.id,tx=>tx`select adminpoint.record_formapoint_event(${ctx.project},${event})`);}
