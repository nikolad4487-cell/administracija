import {tokenSessionId} from '@/lib/server/session-policy';
import {NextResponse} from 'next/server';
import {sameOrigin} from '@/lib/server/login-security';
import {clearSession} from '@/lib/server/session-cookies';
import {cookieIdentity} from '@/lib/server/cookie-identity';
import {withTenant} from '@/lib/server/tenant';
import {authRequest} from '@/lib/server/supabase-auth';
export async function POST(request:Request) {
 if(!sameOrigin(request))return NextResponse.json({error:'Zahtjev nije dopušten.'},{status:403});
 const json=new URL(request.url).searchParams.get('format')==='json';
 const global=new URL(request.url).searchParams.get('scope')==='global';
 try{
  const identity=await cookieIdentity();
  if(global&&!identity)return NextResponse.json({error:'Za odjavu svih uređaja potrebna je ponovna prijava.'},{status:401});
  if(identity){
   if(global)await withTenant(identity.id,async tx=>{await tx`select adminpoint.revoke_my_sessions()`;});
   if(!global)await withTenant(identity.id,async tx=>{await tx`select adminpoint.revoke_my_session(${tokenSessionId(identity.token)}::uuid)`;});
   const result=await authRequest('logout?scope='+(global?'global':'local'),{method:'POST',headers:{authorization:'Bearer '+identity.token}});
   if(global&&!result.ok)return clearSession(NextResponse.json({error:'Postojeći tokeni su opozvani; potpuna odjava kod pružatelja nije potvrđena.'},{status:503}));
  }
 }catch{if(global)return NextResponse.json({error:'Odjava svih uređaja nije potvrđena.'},{status:503});}
 return clearSession(json?NextResponse.json({ok:true}):NextResponse.redirect(new URL('/login',request.url),303));
}
