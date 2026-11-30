import {boundedJson,InputError} from '@/lib/server/request-json';
import {z} from 'zod';
import {sameOrigin} from '@/lib/server/login-security';
import {cookieIdentity} from '@/lib/server/cookie-identity';
import {withTenant} from '@/lib/server/tenant';
export async function POST(request:Request){
 const headers={'Cache-Control':'no-store'};
 const fail=(error:string,status:number)=>Response.json({error},{status,headers});
 if(!sameOrigin(request))return fail('Zahtjev nije dopušten.',403);
 try{
  const identity=await cookieIdentity();if(!identity)return fail('Sesija je istekla.',401);
  const data=z.object({display_name:z.string().trim().min(1).max(100)}).strict().safeParse(await boundedJson(request));
  if(!data.success)return fail('Unesite ime od 1 do 100 znakova.',400);
  const profile=await withTenant(identity.id,async tx=>{const [p]=await tx`update adminpoint.profiles set display_name=${data.data.display_name} where id=${identity.id} returning id,display_name`;return p;});
  if(!profile)return fail('Profil nije dostupan.',403);
  return Response.json({profile},{headers});
 }catch(error){if(error instanceof InputError)return fail(error.message,error.status);return fail('Spremanje profila nije uspjelo.',503);}
}
export async function GET(){
 try{
  const identity=await cookieIdentity();if(!identity)return Response.json({error:'Sesija je istekla.'},{status:401,headers:{'Cache-Control':'no-store'}});
  const profile=await withTenant(identity.id,async tx=>{const [p]=await tx`select id,display_name from adminpoint.profiles where id=${identity.id}`;return p;});
  return Response.json({profile},{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'Profil nije dostupan.'},{status:503,headers:{'Cache-Control':'no-store'}});}
}
