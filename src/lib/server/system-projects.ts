import 'server-only';
import {z} from 'zod';
import {requestIdentity} from './request-identity';
import {requestScope} from './project-scope';
import {withTenant} from './tenant';
import {boundedJson,InputError} from './request-json';
import {businessJson,businessFailure} from './business/records';
const fields={organizationId:z.uuid().nullable(),organizationName:z.string().trim().min(1).max(200).nullable(),name:z.string().trim().min(1).max(200),description:z.string().max(4000),currency:z.string().regex(/^[A-Z]{3}$/),language:z.string().regex(/^[a-z]{2}(-[A-Z]{2})?$/),timezone:z.string().max(100).refine(value=>{try{new Intl.DateTimeFormat('hr',{timeZone:value});return true;}catch{return false;}}),administratorEmail:z.email().max(254).nullable()};
export const projectCommand=z.discriminatedUnion('action',[
 z.object({action:z.literal('create'),...fields}).strict(),
 z.object({action:z.literal('update'),id:z.uuid(),revision:z.number().int().positive(),...fields}).strict(),
 z.object({action:z.literal('delete'),id:z.uuid(),revision:z.number().int().positive(),confirmation:z.string().min(1).max(200)}).strict(),
 z.object({action:z.literal('restore'),id:z.uuid(),revision:z.number().int().positive()}).strict()
]);
async function systemIdentity(request:Request,mutation:boolean){
 const identity=await requestIdentity(request,mutation);
 if(!identity)throw new InputError('Prijava je potrebna.',401);
 if(!requestScope(request).central)throw new InputError('Upravljanje projektima dostupno je na središnjoj AdmiNova adresi.',403);
 return identity;
}
export async function systemProjects(request:Request,mutation=false){
 try{
  const identity=await systemIdentity(request,mutation);
  return await withTenant(identity.id,async tx=>{
   const [schema]=await tx`select to_regprocedure('adminpoint.is_system_administrator()') is not null as ready`;
   if(!schema.ready)throw new InputError('Upravljanje projektima čeka aktivaciju administratora sustava.',503);
   const [permission]=await tx`select adminpoint.is_system_administrator() as allowed`;
   if(!permission.allowed)throw new InputError('Samo administrator sustava može upravljati projektima.',403);
   if(!mutation){const [row]=await tx`select adminpoint.system_project_snapshot() as data`;return businessJson(row.data);}
   const body=projectCommand.parse(await boundedJson(request,12000));
   if(body.action==='delete'||body.action==='restore'){
    await tx`select adminpoint.system_project_lifecycle(${body.id},${body.revision},${body.action},${body.action==='delete'?body.confirmation:null})`;
    return businessJson({ok:true,id:body.id});
   }
   const [result]=await tx`select adminpoint.system_save_project(${body.action==='create'?null:body.id},${body.action==='create'?0:body.revision},${body.organizationId},${body.organizationName},${body.name},${body.description},${body.currency},${body.language},${body.timezone},${body.administratorEmail}) as id`;
   return businessJson({ok:true,id:result.id},body.action==='create'?201:200);
  });
 }catch(error){
  const code=typeof error==='object'&&error!==null&&'code' in error?error.code:null;
  if(code==='40001')return businessJson({error:'Projekt je u međuvremenu promijenjen. Osvježite popis pa ponovite radnju.'},409);
  if(code==='P0002')return businessJson({error:'Projekt nije dostupan.'},404);
  if(code==='22023')return businessJson({error:'Provjerite organizaciju, podatke projekta i potvrđeni administratorski račun. Za brisanje unesite točan naziv projekta.'},400);
  return businessFailure(error);
 }
}
