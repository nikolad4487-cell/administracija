import {cookies} from 'next/headers';
import {NextResponse} from 'next/server';
import {sameOrigin,REFRESH_COOKIE} from '@/lib/server/login-security';
import {authRequest} from '@/lib/server/supabase-auth';
import {sessionSchema,setSession,clearSession} from '@/lib/server/session-cookies';
import {withTenant} from '@/lib/server/tenant';
import {sessionAllowed,tokenSessionId,mfaSatisfied} from '@/lib/server/session-policy';
export async function POST(request:Request){
 if(!sameOrigin(request))return NextResponse.json({error:'Zahtjev nije dopušten.'},{status:403});
 const refresh=(await cookies()).get(REFRESH_COOKIE)?.value;
 if(!refresh)return clearSession(NextResponse.json({error:'Potrebna je nova prijava.'},{status:401}));
 try{
  const result=await authRequest('token?grant_type=refresh_token',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({refresh_token:refresh})});
  if(!result.ok){if(result.status>=500)throw new Error();return clearSession(NextResponse.json({error:'Sesija je istekla.'},{status:401}));}
  const provider=await result.json(),session=sessionSchema.parse(provider);
  if(!mfaSatisfied(provider.user,session.access_token))return clearSession(NextResponse.json({error:'Potrebna je dvofaktorska prijava.'},{status:401}));
  const profile=await withTenant(session.user.id,async tx=>{const [p]=await tx`select p.sessions_revoked_before from adminpoint.profiles p join adminpoint.auth_sessions s on s.user_id=p.id where p.id=${session.user.id} and s.id=${tokenSessionId(session.access_token)}::uuid and s.revoked_at is null`;return p;});
  // Revoked refresh tokens are also rejected by Supabase. App cutoff blocks already-issued JWTs.
  if(!profile||!sessionAllowed(session.access_token,profile.sessions_revoked_before))return clearSession(NextResponse.json({error:'Sesija je opozvana.'},{status:401}));
  return setSession(NextResponse.json({ok:true}),session);
 }catch{return NextResponse.json({error:'Obnova sesije trenutačno nije dostupna.'},{status:503,headers:{'Cache-Control':'no-store'}});}
}
