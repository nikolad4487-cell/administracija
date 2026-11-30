import {NextResponse} from 'next/server';
import {z} from 'zod';
import {tokenSessionId,mfaSatisfied} from '@/lib/server/session-policy';
import {withTenant} from '@/lib/server/tenant';
import {sessionSchema,setSession} from '@/lib/server/session-cookies';
import {sameOrigin} from '@/lib/server/login-security';
export const dynamic='force-dynamic';
export async function POST(request:Request) {
 const headers={'Cache-Control':'no-store'};
 const fail=(error:string,status:number)=>NextResponse.json({error},{status,headers});
 if(!sameOrigin(request))return fail('Zahtjev nije dopušten.',403);
 if(!request.headers.get('content-type')?.startsWith('application/json'))return fail('Neispravan zahtjev.',415);
 const reader=request.body?.getReader();if(!reader)return fail('Neispravan zahtjev.',400);
 const chunks:Uint8Array[]=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4096){await reader.cancel();return fail('Zahtjev je prevelik.',413);}chunks.push(value);}}
 catch{return fail('Neispravan zahtjev.',400);}finally{reader.releaseLock();}
 const buffer=new Uint8Array(size);let offset=0;for(const chunk of chunks){buffer.set(chunk,offset);offset+=chunk.length;}
 const raw=new TextDecoder().decode(buffer);
 let credentials;
 try {credentials=z.object({email:z.email().max(254),password:z.string().min(1).max(1024)}).parse(JSON.parse(raw));}
 catch{return fail('Unesite valjanu e-mail adresu i lozinku.',400);}
 const base=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!base||!key)return fail('Prijava još nije konfigurirana na ovom poslužitelju.',503);
 try {
  const url=new URL('/auth/v1/token?grant_type=password',base);if(url.protocol!=='https:')throw new Error();
  const response=await fetch(url,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(credentials),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(response.status>=500)return fail('Usluga prijave trenutačno nije dostupna.',503);
  if(!response.ok)return fail(response.status===429?'Previše pokušaja. Pokušajte kasnije.':'E-mail ili lozinka nisu ispravni, ili račun nije potvrđen.',response.status===429?429:401);
  const provider=await response.json();
  const session=sessionSchema.parse(provider);
  if(!mfaSatisfied(provider.user,session.access_token))return fail('Račun zahtijeva dvofaktorsku provjeru. Dovršetak MFA prijave još nije dostupan.',403);
  const profile=await withTenant(session.user.id,async tx=>{
   await tx`insert into adminpoint.profiles(id,display_name) values(${session.user.id},'Korisnik') on conflict(id) do nothing`;
   const [p]=await tx`select id from adminpoint.profiles where id=${session.user.id}`;
   if(p){
    const sid=tokenSessionId(session.access_token);if(!sid)throw new Error('missing_session_id');
    await tx`insert into adminpoint.auth_sessions(id,user_id) values(${sid},${session.user.id}) on conflict(id) do nothing`;
    await tx`insert into adminpoint.auth_events(user_id,kind) values(${session.user.id},'signed_in')`;
   }
   return p;
  });
  if(!profile)return fail('Račun nije dostupan.',403);
  return setSession(NextResponse.json({ok:true},{headers}),session);
 }catch{return fail('Usluga prijave trenutačno nije dostupna.',503);}
}
