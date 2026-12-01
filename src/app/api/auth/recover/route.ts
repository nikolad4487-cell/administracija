import {NextResponse} from 'next/server';
import {z} from 'zod';
import {sameOrigin,requestOrigin} from '@/lib/server/login-security';
import {boundedJson,InputError} from '@/lib/server/request-json';
import {pkcePair} from '@/lib/server/recovery-policy';
import {recoveryVerifier} from '@/lib/server/session-cookies';
import {authRequest} from '@/lib/server/supabase-auth';
import {database} from '@/lib/server/database';
import {requestScope,publicLoginBranding} from '@/lib/server/project-scope';
export async function POST(request:Request){
 const fail=(error:string,status:number)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
 if(!sameOrigin(request))return fail('Zahtjev nije dopušten.',403);
 if(process.env.AUTH_RECOVERY_ENABLED!=='true')return fail('Oporavak lozinke još nije aktiviran. Obratite se administratoru.',503);
 try{
  const data=z.object({email:z.email().max(254)}).strict().safeParse(await boundedJson(request));if(!data.success)return fail('Unesite valjanu e-mail adresu.',400);
  const scope=requestScope(request);
  if(!scope.central){const sql=database();if(!sql||!await sql.begin(tx=>publicLoginBranding(tx,scope.hostname)))return fail('Domena nije dopuštena.',403);}
  const origin=requestOrigin(request);if(!origin.startsWith('https://'))return fail('Za oporavak je potreban HTTPS.',400);
  const pair=pkcePair();
  const r=await authRequest('recover?redirect_to='+encodeURIComponent(origin+'/auth/callback'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:data.data.email,code_challenge:pair.challenge,code_challenge_method:'s256'})});
  if(r.status>=500)return fail('Usluga slanja trenutačno nije dostupna.',503);
  if(r.status===429)return fail('Previše pokušaja. Pokušajte kasnije.',429);
  const result=NextResponse.json({message:'Ako račun postoji i slanje je dostupno, primit ćete poveznicu za oporavak. Otvorite je u ovom pregledniku.'},{status:202,headers:{'Cache-Control':'no-store'}});
  return r.ok?recoveryVerifier(result,pair.verifier):result;
 }catch(error){if(error instanceof InputError)return fail(error.message,error.status);return fail('Oporavak trenutačno nije dostupan.',503);}
}
