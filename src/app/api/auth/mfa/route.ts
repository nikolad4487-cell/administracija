import {cookies} from 'next/headers';
import {NextResponse} from 'next/server';
import {z} from 'zod';
import {authRequest} from '@/lib/server/supabase-auth';
import {MFA_COOKIE,MFA_FLOW_COOKIE,sameOrigin} from '@/lib/server/login-security';
import {cookieIdentity} from '@/lib/server/cookie-identity';
import {withTenant} from '@/lib/server/tenant';
import {sessionAllowed} from '@/lib/server/session-policy';
import {mfaAction,factorsFor,assuranceLevel,enrollmentSchema} from '@/lib/server/mfa-policy';
import {sessionSchema,setSession,recoverySession} from '@/lib/server/session-cookies';
import {establishSession} from '@/lib/server/establish-session';
import {recoveryToken} from '@/lib/server/recovery-policy';
import {boundedJson,InputError} from '@/lib/server/request-json';
export const dynamic='force-dynamic';
const fail=(error:string,status:number)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
async function identity(){
 const pending=(await cookies()).get(MFA_COOKIE)?.value;
 if(!pending){const current=await cookieIdentity();if(!current)return null;const r=await authRequest('user',{headers:{authorization:'Bearer '+current.token}});return r.ok?{...current,pending:false,user:await r.json()}:null;}
 const r=await authRequest('user',{headers:{authorization:'Bearer '+pending}});if(!r.ok)return null;
 const user=await r.json(),parsed=z.object({id:z.string().uuid()}).safeParse(user);if(!parsed.success)return null;
 const profile=await withTenant(parsed.data.id,async tx=>{const [p]=await tx`select sessions_revoked_before from adminpoint.profiles where id=${parsed.data.id}`;return p;});
 return profile&&sessionAllowed(pending,profile.sessions_revoked_before)?{id:parsed.data.id,token:pending,user,pending:true}:null;
}
export async function GET(){try{const current=await identity();if(!current)return fail('Potrebna je nova prijava.',401);return NextResponse.json({pending:current.pending,factors:factorsFor(current.user)},{headers:{'Cache-Control':'no-store'}});}catch{return fail('Provjera autentifikatora nije dostupna.',503);}}
export async function POST(request:Request){
 if(!sameOrigin(request))return fail('Zahtjev nije dopušten.',403);
 try{
  const current=await identity();if(!current)return fail('Potrebna je nova prijava.',401);
  const parsed=mfaAction.safeParse(await boundedJson(request));if(!parsed.success)return fail('Provjerite odabrani autentifikator i šesteroznamenkasti kod.',400);
  const data=parsed.data,headers={authorization:'Bearer '+current.token,'Content-Type':'application/json'};
  if(data.action==='enroll'){
   if(current.pending)return fail('Najprije dovršite prijavu.',403);
   const r=await authRequest('factors',{method:'POST',headers,body:JSON.stringify({factor_type:'totp',friendly_name:'AdmiNova '+new Date().toISOString().slice(0,19)})});
   if(!r.ok)return fail('Dodavanje autentifikatora nije uspjelo.',400);
   const raw=await r.json(),factor=enrollmentSchema.safeParse(raw);
   if(!factor.success){if(z.string().uuid().safeParse(raw.id).success)await authRequest('factors/'+raw.id,{method:'DELETE',headers});return fail('Format autentifikatora nije podržan.',503);}
   return NextResponse.json(factor.data,{headers:{'Cache-Control':'no-store'}});
  }
  const factor=factorsFor(current.user).find(f=>f.id===data.factor_id);
  if(!factor)return fail('Autentifikator nije dostupan.',404);
  if(data.action==='remove'){
   if(current.pending||factor.status==='verified'&&assuranceLevel(current.token)!=='aal2')return fail('Za isključivanje je potrebna dvofaktorska prijava.',403);
   const r=await authRequest('factors/'+factor.id,{method:'DELETE',headers});
   return r.ok?NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}}):fail('Isključivanje nije uspjelo.',400);
  }
  const challenge=await authRequest('factors/'+factor.id+'/challenge',{method:'POST',headers,body:'{}'});if(!challenge.ok)return fail('Provjera nije dostupna. Pokušajte kasnije.',400);
  const id=z.object({id:z.string().uuid()}).parse(await challenge.json()).id;
  const result=await authRequest('factors/'+factor.id+'/verify',{method:'POST',headers,body:JSON.stringify({challenge_id:id,code:data.code})});
  if(!result.ok)return fail('Kod nije ispravan ili je istekao.',400);
  const proof=await result.json();
  const userResponse=await authRequest('user',{headers:{authorization:'Bearer '+proof.access_token}});
  if(!userResponse.ok)return fail('Provjera identiteta nije uspjela.',403);
  proof.user=await userResponse.json();
  const session=sessionSchema.parse(proof);
  if(session.user.id!==current.id||assuranceLevel(session.access_token)!=='aal2')return fail('Provjera identiteta nije uspjela.',403);
  const stillAllowed=await withTenant(current.id,async tx=>{const [p]=await tx`select sessions_revoked_before from adminpoint.profiles where id=${current.id}`;return p&&sessionAllowed(current.token,p.sessions_revoked_before)&&sessionAllowed(session.access_token,p.sessions_revoked_before);});
  if(!stillAllowed)return fail('Sesija je opozvana. Ponovno se prijavite.',403);
  if((await cookies()).get(MFA_FLOW_COOKIE)?.value==='recovery'){
   if(!recoveryToken(session.access_token))return fail('Nedostaje sigurna sesija oporavka.',403);
   return recoverySession(NextResponse.json({ok:true,recovery:true}),session.access_token);
  }
  if(!await establishSession(session,current.token))return fail('Račun nije dostupan.',403);
  return setSession(NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}}),session);
 }catch(error){if(error instanceof InputError)return fail(error.message,error.status);return fail('Dvofaktorska provjera trenutačno nije dostupna.',503);}
}
