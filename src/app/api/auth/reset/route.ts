import {cookies} from 'next/headers';
import {NextResponse} from 'next/server';
import {z} from 'zod';
import {RECOVERY_COOKIE,sameOrigin} from '@/lib/server/login-security';
import {boundedJson,InputError} from '@/lib/server/request-json';
import {recoveryToken} from '@/lib/server/recovery-policy';
import {mfaSatisfied,sessionAllowed} from '@/lib/server/session-policy';
import {authRequest} from '@/lib/server/supabase-auth';
import {withTenant} from '@/lib/server/tenant';
import {clearSession} from '@/lib/server/session-cookies';
export async function POST(request:Request){
 const fail=(error:string,status:number)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
 if(!sameOrigin(request))return fail('Zahtjev nije dopušten.',403);
 let changed=false;
 try{
  const token=(await cookies()).get(RECOVERY_COOKIE)?.value;if(!token)return fail('Poveznica je istekla. Pokrenite novi oporavak.',401);
  const data=z.object({password:z.string().min(12).max(128).refine(v=>/\S/.test(v))}).strict().safeParse(await boundedJson(request));if(!data.success)return fail('Lozinka mora imati najmanje 12 znakova.',400);
  const check=await authRequest('user',{headers:{authorization:'Bearer '+token}});if(!check.ok)return clearSession(fail('Sesija oporavka je istekla.',401));
  const user=z.object({id:z.string().uuid()}).parse(await check.clone().json()),provider=await check.json();
  if(!recoveryToken(token)||!mfaSatisfied(provider,token))return fail('Potrebna je sigurna sesija oporavka i dodatna provjera računa.',403);
  const profile=await withTenant(user.id,async tx=>{const [p]=await tx`select sessions_revoked_before from adminpoint.profiles where id=${user.id}`;return p;});
  if(!profile||!sessionAllowed(token,profile.sessions_revoked_before))return clearSession(fail('Račun ili sesija nisu dostupni.',403));
  const updated=await authRequest('user',{method:'PUT',headers:{authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({password:data.data.password})});if(!updated.ok)return fail('Nova lozinka nije prihvaćena.',400);
  changed=true;
  await withTenant(user.id,async tx=>{await tx`select adminpoint.revoke_my_sessions()`;await tx`insert into adminpoint.auth_events(user_id,kind) values(${user.id},'password_changed')`;});
  const logout=await authRequest('logout?scope=global',{method:'POST',headers:{authorization:'Bearer '+token}});
  return clearSession(logout.ok?NextResponse.json({ok:true}):fail('Lozinka je promijenjena, ali potpuna odjava nije potvrđena.',503));
 }catch(error){if(error instanceof InputError)return fail(error.message,error.status);return changed?clearSession(fail('Lozinka je promijenjena. Ponovno se prijavite; provjera odjave nije dovršena.',503)):fail('Oporavak trenutačno nije dostupan.',503);}
}
