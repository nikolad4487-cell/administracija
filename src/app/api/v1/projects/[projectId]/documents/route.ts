import { z } from 'zod';
import { authenticatedUser,withTenant } from '@/lib/server/tenant';
import { scopedProject } from '@/lib/server/project-scope';
import { storageRequest,objectPath,BUCKET } from '@/lib/server/storage';
import { FileError,validateFile,readBoundedBody } from '@/lib/server/files';
import { logError } from '@/lib/server/logger';
export const dynamic='force-dynamic';
export async function POST(request:Request,context:{params:Promise<{projectId:string}>}) {
 const requestId=crypto.randomUUID(),headers={'Cache-Control':'no-store'};
 const reply=(error:string,status:number)=>Response.json({error,requestId},{status,headers});
 let document:{id:string;organization_id:string;project_id:string;storage_key:string}|undefined;
 let user:string|null=null;
 try {
  user=await authenticatedUser(request);if(!user)return reply('Potrebna je prijava.',401);
  const parsed=z.string().uuid().safeParse((await context.params).projectId);if(!parsed.success)return reply('Neispravan projekt.',400);
  // Check tenant, host and write permission before reading a potentially large request.
  const project=await withTenant(user,async tx=>{
   const p=await scopedProject(tx,request,parsed.data);if(!p)return null;
   const [permission]=await tx`select adminpoint.allowed(${p.organization_id},${p.id},'documents.write') as ok, exists(select 1 from adminpoint.enabled_modules where project_id=${p.id} and module_code='documents' and enabled) as enabled`;
   return permission.ok&&permission.enabled?p:null;
  });
  if(!project)return reply('Projekt nije dostupan.',404);
  let filename:string;
  try {filename=decodeURIComponent(request.headers.get('x-file-name')||'');}catch {return reply('Neispravan naziv datoteke.',400);}
  const bytes=await readBoundedBody(request);
  const mime=validateFile(filename,request.headers.get('content-type')||'',bytes);
  document=await withTenant(user,async tx=>{
   const p=await scopedProject(tx,request,parsed.data);if(!p)throw new Error('scope_revoked');
   const [d]=await tx`insert into adminpoint.documents(organization_id,project_id,filename,mime_type,size_bytes) values(${p.organization_id},${p.id},${filename},${mime},${bytes.length}) returning id,organization_id,project_id,storage_key`;
   return d as typeof document;
  });
  if(!document)throw new Error('missing_document');
  const uploaded=await storageRequest(`object/${BUCKET}/${objectPath(document)}`,request.headers.get('authorization')!,{method:'POST',headers:{'Content-Type':mime,'x-upsert':'false'},body:bytes});
  if(!uploaded.ok)throw new Error('upload_failed');
  const finalized=await withTenant(user,async tx=>{
   const [d]=await tx`update adminpoint.documents set upload_state='available' where id=${document!.id} returning id`;return d;
  });
  if(!finalized)throw new Error('permission_revoked');
  return Response.json({document:{id:document.id,filename,mime_type:mime,size_bytes:bytes.length},requestId},{status:201,headers});
 } catch(error) {
  // Leave ambiguous failures pending: never claim success, never delete an unrelated object.
  // Operator can reconcile pending rows and orphan objects after checking Storage state.
  if(error instanceof FileError)return reply(error.message,400);
  logError('document_upload_failed',requestId);return reply('Prijenos nije potvrđen. Obratite se administratoru prije ponavljanja.',503);
 }
}
