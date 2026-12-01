import {cookies} from 'next/headers';
import {NextResponse} from 'next/server';
import {PKCE_COOKIE,requestOrigin} from '@/lib/server/login-security';
import {authRequest} from '@/lib/server/supabase-auth';
import {sessionSchema,recoverySession,recoveryMfa} from '@/lib/server/session-cookies';
import {recoveryToken} from '@/lib/server/recovery-policy';
import {mfaSatisfied,sessionAllowed} from '@/lib/server/session-policy';
import {withTenant} from '@/lib/server/tenant';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 const origin=requestOrigin(request),url=new URL(request.url);
 const failed=()=>{const r=NextResponse.redirect(new URL('/forgot-password?error=callback',origin),303);r.cookies.set(PKCE_COOKIE,'',{path:'/',httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',maxAge:0});r.headers.set('Cache-Control','no-store');r.headers.set('Referrer-Policy','no-referrer');return r;};
 try{
  const code=url.searchParams.get('code'),verifier=(await cookies()).get(PKCE_COOKIE)?.value;
  if(!code||code.length>4096||!verifier||verifier.length>128)return failed();
  const r=await authRequest('token?grant_type=pkce',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({auth_code:code,code_verifier:verifier})});
  if(!r.ok)return failed();
  const provider=await r.json(),session=sessionSchema.parse(provider);if(!recoveryToken(session.access_token))return failed();
  const profile=await withTenant(session.user.id,async tx=>{await tx`insert into adminpoint.profiles(id,display_name) values(${session.user.id},'Korisnik') on conflict(id) do nothing`;const [p]=await tx`select sessions_revoked_before from adminpoint.profiles where id=${session.user.id}`;return p;});
  if(!profile||!sessionAllowed(session.access_token,profile.sessions_revoked_before))return failed();
  const mfa=mfaSatisfied(provider.user,session.access_token);
  const response=NextResponse.redirect(new URL(mfa?'/reset-password':'/mfa',origin),303);
  response.headers.set('Referrer-Policy','no-referrer');
  return mfa?recoverySession(response,session.access_token):recoveryMfa(response,session.access_token);
 }catch{return failed();}
}
