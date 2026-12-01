import { z } from 'zod';
import { withTenant } from '@/lib/server/tenant';
import { scopedProject } from '@/lib/server/project-scope';
import { storageRequest,objectPath,BUCKET } from '@/lib/server/storage';
import { logError } from '@/lib/server/logger';
import {requestIdentity} from '@/lib/server/request-identity';
import {InputError} from '@/lib/server/request-json';
export const dynamic='force-dynamic';
// POST prevents prefetching signed links. Cookie mutations require same-origin.
export async function POST(request:Request,context:{params:Promise<{projectId:string;documentId:string}>}) {
 const requestId=crypto.randomUUID(),headers={'Cache-Control':'no-store'};
 const reply=(error:string,status:number)=>Response.json({error,requestId},{status,headers});
 try {
  const identity=await requestIdentity(request,true);const user=identity?.id;if(!identity||!user)return reply('Potrebna je prijava.',401);
  const ids=z.object({projectId:z.string().uuid(),documentId:z.string().uuid()}).safeParse(await context.params);
  if(!ids.success)return reply('Neispravni identifikatori.',400);
  const document=await withTenant(user,async tx=>{
   const p=await scopedProject(tx,request,ids.data.projectId);if(!p)return null;
   const [d]=await tx`select organization_id,project_id,storage_key,filename from adminpoint.documents where id=${ids.data.documentId} and project_id=${p.id} and upload_state='available'`;
   return d as {organization_id:string;project_id:string;storage_key:string;filename:string}|undefined;
  });
  if(!document)return reply('Dokument nije dostupan.',404);
  const response=await storageRequest(`object/sign/${BUCKET}/${objectPath(document)}`,identity.authorization,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expiresIn:60})});
  if(!response.ok)throw new Error('sign_failed');
  const data=z.object({signedURL:z.string()}).parse(await response.json());
  const base=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!);
  const url=new URL('/storage/v1'+data.signedURL,base);
  if(url.origin!==base.origin || !url.pathname.startsWith('/storage/v1/object/sign/'+BUCKET+'/'))throw new Error('invalid_signed_path');
  url.searchParams.set('download',document.filename);
  return Response.json({url:url.toString(),expiresIn:60,requestId},{headers});
 }catch(error) {if(error instanceof InputError)return reply(error.message,error.status);logError('document_download_failed',requestId);return reply('Preuzimanje trenutačno nije dostupno.',503);}
}
