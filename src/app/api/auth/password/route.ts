import {NextResponse} from 'next/server';
import {z} from 'zod';
import {sameOrigin} from '@/lib/server/login-security';
import {cookieIdentity} from '@/lib/server/cookie-identity';
import {authRequest} from '@/lib/server/supabase-auth';
import {boundedJson,InputError} from '@/lib/server/request-json';
import {withTenant} from '@/lib/server/tenant';
import {clearSession} from '@/lib/server/session-cookies';
export async function POST(request:Request){
 const fail=(error:string,status:number)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
 if(!sameOrigin(request))return fail('Zahtjev nije dopušten.',403);
 let changed=false;
 try{
  const identity=await cookieIdentity();if(!identity)return fail('Potrebna je ponovna prijava.',401);
  const data=z.object({current_password:z.string().min(1).max(1024),password:z.string().min(12).max(128).refine(value=>/\S/.test(value))}).strict().safeParse(await boundedJson(request));
  if(!data.success)return fail('Nova lozinka mora imati najmanje 12 znakova.',400);
  const user=await authRequest('user',{headers:{authorization:'Bearer '+identity.token}});if(!user.ok)return fail('Potrebna je ponovna prijava.',401);
  const account=await user.json();if(typeof account.email!=='string')return fail('Promjena nije dostupna za ovu vrstu računa.',400);
  const check=await authRequest('token?grant_type=password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:account.email,password:data.data.current_password})});
  if(!check.ok)return fail(check.status>=500?'Usluga nije dostupna.':'Trenutačna lozinka nije ispravna.',check.status>=500?503:401);
  const verified=await check.json();if(verified.user?.id!==identity.id)throw new Error('identity_mismatch');
  const result=await authRequest('user',{method:'PUT',headers:{authorization:'Bearer '+identity.token,'Content-Type':'application/json'},body:JSON.stringify({password:data.data.password})});
  if(!result.ok)return fail('Pružatelj nije prihvatio novu lozinku.',400);
  changed=true;
  await withTenant(identity.id,async tx=>{await tx`select adminpoint.revoke_my_sessions()`;await tx`insert into adminpoint.auth_events(user_id,kind) values(${identity.id},'password_changed')`;});
  const logout=await authRequest('logout?scope=global',{method:'POST',headers:{authorization:'Bearer '+identity.token}});
  if(!logout.ok)return clearSession(fail('Lozinka je promijenjena, ali potpuna odjava nije potvrđena.',503));
  return clearSession(NextResponse.json({ok:true}));
 }catch(error){if(error instanceof InputError)return fail(error.message,error.status);return changed?clearSession(fail('Lozinka je promijenjena. Ponovno se prijavite; provjera odjave nije dovršena.',503)):fail('Promjena lozinke trenutačno nije dostupna.',503);}
}
