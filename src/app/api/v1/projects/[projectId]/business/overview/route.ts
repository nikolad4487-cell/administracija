import {z} from 'zod';
import {FpError} from '@/lib/server/integrations/formapoint-client';
import {moduleContext,businessJson,businessFailure} from '@/lib/server/business/records';
import {withTenant} from '@/lib/server/tenant';
import {fullContext,executeBridge} from '@/lib/server/integrations/formapoint-bridge';
export const dynamic='force-dynamic';
export async function GET(request:Request,context:{params:Promise<{projectId:string}>}){try{
 const module=z.enum(['dashboard','analytics','audit']).parse(new URL(request.url).searchParams.get('module'));
 const project=(await context.params).projectId,ctx=await moduleContext(request,project,module);
 const result=await withTenant(ctx.identity.id,async tx=>{
  const counts=await tx`select resource,count(*)::int as count from adminpoint.business_records where project_id=${project} and not archived group by resource order by resource`;
  const financial=await tx`select data->>'direction' as direction,coalesce(sum((data->>'amount_cents')::bigint),0)::text as cents from adminpoint.business_records where project_id=${project} and resource='transactions' and not archived and data->>'status'='realizirano' group by data->>'direction'`;
  const deadlines=await tx`select id,resource,data->>'name' as name,data->>'due_on' as due_on from adminpoint.business_records where project_id=${project} and not archived and data->>'due_on' is not null and data->>'status' not in('dovršeno','completed','cancelled','otkazan','riješen','zatvoren') order by data->>'due_on' limit 10`;
  const audit=module==='audit'?await tx`select id,action,created_at from adminpoint.audit_logs where project_id=${project} order by created_at desc,id limit 100`:[];
  return {counts,financial,deadlines,audit};
 });
 let source:unknown=null;if(ctx.project.provider==='formapoint'){
  const remote=await fullContext(request,project),path=module==='audit'?'/rest/v1/audit_logs?select=id,action,created_at&order=created_at.desc&limit=100':'/rest/v1/rpc/admin_summary',method=module==='audit'?'GET':'POST';
  const r=await executeBridge(remote,request,'supabase',path,method,method==='POST'?new TextEncoder().encode('{}'):undefined);if(!r.ok)throw new FpError(503,'Pregled povezanog izvora trenutačno nije dostupan.');if(r.ok){source=await r.json();if(module!=='audit'&&source&&typeof source==='object'&&!Array.isArray(source)){const permissions=await withTenant(ctx.identity.id,tx=>tx`select m.code,adminpoint.business_allowed(${ctx.project.organization_id},${project},m.code) as readable from adminpoint.modules m where m.code in('access','clients','finance','payments','communications','support')`);const allowed=new Set(permissions.filter(p=>p.readable).map(p=>p.code)),fields:Record<string,string[]>={users:['access'],revenue_month:['finance','payments'],messages_month:['communications'],inquiries_week:['support']};source=Object.fromEntries(Object.entries(source).filter(([key])=>fields[key]?.some(c=>allowed.has(c))));}}
 }
 return businessJson({...result,source,provider:ctx.project.provider});
 }catch(e){return businessFailure(e);}}
