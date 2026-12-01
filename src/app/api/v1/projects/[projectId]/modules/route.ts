import {z} from 'zod';
import {requestIdentity} from '@/lib/server/request-identity';
import {withTenant} from '@/lib/server/tenant';
import {scopedProject} from '@/lib/server/project-scope';
import {boundedJson,InputError} from '@/lib/server/request-json';
export const dynamic='force-dynamic';
const fail=(error:string,status:number)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
type Context={params:Promise<{projectId:string}>};
export async function GET(request:Request,context:Context){
 try{
  const user=await requestIdentity(request);if(!user)return fail('Potrebna je prijava.',401);
  const id=z.string().uuid().safeParse((await context.params).projectId);if(!id.success)return fail('Neispravan projekt.',400);
  const result=await withTenant(user.id,async tx=>{
   const project=await scopedProject(tx,request,id.data);if(!project)return null;
   const modules=await tx`select m.code,m.name,m.description,m.category,m.icon,m.version,m.status,m.development_phase,m.dependencies,m.required_permissions,coalesce(e.enabled,false) as enabled from adminpoint.modules m left join adminpoint.enabled_modules e on e.module_code=m.code and e.project_id=${project.id} order by m.category,m.name`;
   const [permission]=await tx`select adminpoint.allowed(${project.organization_id},${project.id},'project.manage') as manage`;
   return {modules,canManage:permission.manage};
  });
  return result?Response.json(result,{headers:{'Cache-Control':'no-store'}}):fail('Projekt nije dostupan.',404);
 }catch{return fail('Registar modula trenutačno nije dostupan.',503);}
}
export async function POST(request:Request,context:Context){
 try{
  const user=await requestIdentity(request,true);if(!user)return fail('Potrebna je prijava.',401);
  const id=z.string().uuid().safeParse((await context.params).projectId),body=z.object({code:z.string().regex(/^[a-z][a-z0-9_]{0,63}$/),enabled:z.boolean()}).strict().safeParse(await boundedJson(request));
  if(!id.success||!body.success)return fail('Neispravan zahtjev.',400);
  const found=await withTenant(user.id,async tx=>{const p=await scopedProject(tx,request,id.data);if(!p)return false;await tx`select adminpoint.set_project_module(${p.id},${body.data.code},${body.data.enabled})`;return true;});
  return found?Response.json({ok:true},{headers:{'Cache-Control':'no-store'}}):fail('Projekt nije dostupan.',404);
 }catch(error){
  if(error instanceof InputError)return fail(error.message,error.status);
  if(error&&typeof error==='object'&&'code' in error){if(error.code==='42501')return fail('Nemate ovlast za upravljanje modulima.',403);if(error.code==='22023')return fail('Modul nije dostupan ili postoje neispunjene ovisnosti.',409);}
  return fail('Promjena modula nije potvrđena.',503);
 }
}
