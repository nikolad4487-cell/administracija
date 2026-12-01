import 'server-only';
import {withTenant} from './tenant';
import {tokenSessionId,sessionAllowed} from './session-policy';
import type {z} from 'zod';
import type {sessionSchema} from './session-cookies';
export async function establishSession(session:z.infer<typeof sessionSchema>,priorToken?:string){
 return await withTenant(session.user.id,async tx=>{
  await tx`insert into adminpoint.profiles(id,display_name) values(${session.user.id},'Korisnik') on conflict(id) do nothing`;
  const [profile]=await tx`select id,sessions_revoked_before from adminpoint.profiles where id=${session.user.id} for update`;
  if(!profile||!sessionAllowed(session.access_token,profile.sessions_revoked_before)||priorToken&&!sessionAllowed(priorToken,profile.sessions_revoked_before))return false;
  const sid=tokenSessionId(session.access_token);if(!sid)throw new Error('missing_session_id');
  await tx`insert into adminpoint.auth_sessions(id,user_id) values(${sid},${session.user.id}) on conflict(id) do nothing`;
  const [registry]=await tx`select id from adminpoint.auth_sessions where id=${sid} and user_id=${session.user.id} and revoked_at is null`;
  if(!registry)return false;
  await tx`insert into adminpoint.auth_events(user_id,kind) values(${session.user.id},'signed_in')`;
  return true;
 });
}
