import 'server-only';
import type postgres from 'postgres';
import {z} from 'zod';
import {requestIdentity} from '../request-identity';
import {withTenant} from '../tenant';
import {scopedProject} from '../project-scope';
import {FpError} from '../integrations/formapoint-client';
async function inProject<T>(request:Request,project:string,writing:boolean,fn:(tx:postgres.TransactionSql)=>Promise<T>){
 z.uuid().parse(project);const identity=await requestIdentity(request,writing);if(!identity)throw new FpError(401,'Potrebna je prijava.');
 return withTenant(identity.id,async tx=>{if(!await scopedProject(tx,request,project))throw new FpError(404,'Projekt nije dostupan.');return fn(tx);});
}
export async function listNotifications(request:Request,project:string){
 const query=new URL(request.url).searchParams,offset=z.coerce.number().int().min(0).max(10000).parse(query.get('offset')||0),unread=z.enum(['0','1']).parse(query.get('unread')||'0')==='1';
 return inProject(request,project,false,async tx=>{
  const rows=await tx`select * from (
   select id,message,read_at,null::timestamptz as created_at,'system'::text as origin,null::uuid as record_id,null::text as resource,null::text as module_code from adminpoint.notifications where project_id=${project}
   union all
   select a.id,a.message,a.read_at,a.created_at,'business'::text as origin,a.record_id,r.resource,r.module_code from adminpoint.business_alerts a join adminpoint.business_records r on r.id=a.record_id and r.project_id=a.project_id where a.project_id=${project} and not r.archived
  ) items where (${!unread} or read_at is null) order by created_at desc nulls last,id limit 51 offset ${offset}`;
  return {rows:rows.slice(0,50),nextOffset:rows.length>50?offset+50:null};
 });
}
export async function markNotification(request:Request,project:string,body:unknown){
 const input=z.object({id:z.uuid(),origin:z.enum(['system','business']),read:z.boolean()}).strict().parse(body);
 return inProject(request,project,true,async tx=>{
  const table=input.origin==='system'?'adminpoint.notifications':'adminpoint.business_alerts';
  const rows=await tx`update ${tx(table)} set read_at=case when ${input.read} then clock_timestamp() else null end where id=${input.id} and project_id=${project} returning id`;
  if(!rows.length)throw new FpError(404,'Obavijest nije dostupna.');return {ok:true};
 });
}
