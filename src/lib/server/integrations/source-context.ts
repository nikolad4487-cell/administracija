import 'server-only';
import {requestIdentity} from '../request-identity';
import {scopedProject} from '../project-scope';
import {withTenant} from '../tenant';
import {sessionAllowed,tokenSessionId} from '../session-policy';
import {FpError} from './formapoint-client';
export async function sourceContext(request:Request,project:string){const identity=await requestIdentity(request,!['GET','HEAD'].includes(request.method));if(!identity)throw new FpError(401,'Potrebna je nova AdmiNova prijava.');const token=identity.authorization.slice(7),sid=tokenSessionId(token);if(!sid)throw new FpError(401,'Potrebna je nova AdmiNova sesija.');const ctx={id:identity.id,project,sid,token};await sourceGuard(ctx,request);return ctx;}
export async function sourceGuard(ctx:{id:string;project:string;sid:string;token:string},request:Request){return withTenant(ctx.id,async tx=>{const p=await scopedProject(tx,request,ctx.project);if(!p)throw new FpError(404,'Projekt nije dostupan.');const [row]=await tx`select p.sessions_revoked_before,adminpoint.source_connection_readable(${ctx.project}) as allowed from adminpoint.profiles p where p.id=${ctx.id} and not exists(select 1 from adminpoint.auth_sessions s where s.id=${ctx.sid} and s.user_id=p.id and s.revoked_at is not null)`;if(!row?.allowed||!sessionAllowed(ctx.token,row.sessions_revoked_before))throw new FpError(404,'Povezani modul nije dostupan.');return true;});}
