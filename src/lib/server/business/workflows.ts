import 'server-only';
import {createHash,randomUUID} from 'node:crypto';
import {z} from 'zod';
import {businessActions} from '../../business/actions';
import {recordSchema} from '../../business/validation';
import {moduleContext} from './records';
import {withTenant} from '../tenant';
import {fullContext,executeBridge} from '../integrations/formapoint-bridge';
import {FpError} from '../integrations/formapoint-client';
export async function runWorkflow(request:Request,project:string,input:unknown){
 const body=z.object({action:z.literal('workflow'),operation:z.string(),resource:z.string(),data:z.record(z.string(),z.unknown()),confirmed:z.boolean().optional(),requestId:z.uuid()}).strict().parse(input),action=businessActions.find(a=>a.code===body.operation);
 if(!action)throw new FpError(404,'Postupak ne postoji.');
 const data=recordSchema({code:action.resource,module:action.module,title:action.title,singular:action.title,fields:action.fields,columns:[]}).parse(body.data) as Record<string,unknown>;
 const ctx=await moduleContext(request,project,action.module,true);
 if(action.confirmation&&!body.confirmed)throw new FpError(400,'Potrebna je potvrda radnje.');
 if(ctx.project.provider==='formapoint'&&action.source){
  const remote=await fullContext(request,project),target=action.source.kind==='site'?'site':'supabase',path=action.source.kind==='site'?'/api/'+action.source.name:action.source.kind==='rpc'?'/rest/v1/rpc/'+action.source.name:'/functions/v1/'+action.source.name;
  if(data.kind==='percent'&&Number(data.value)>100)throw new FpError(400,'Postotak popusta ne smije biti veći od 100.');
  const payloadData={...data};if(action.code==='create_promotion'){if(data.all_users)payloadData.user_ids=null;else if(!Array.isArray(data.user_ids)||!data.user_ids.length)throw new FpError(400,'Odaberite barem jednog korisnika ili uključite sve.');delete payloadData.all_users;}
  const payload={...payloadData,...(action.source.name==='promotions'?{request_id:body.requestId}:{}),...action.source.fixed,...(action.code==='send_newsletter'?{campaign_id:body.requestId}:{})};
  const headers=new Headers(request.headers);headers.set('Content-Type','application/json');const forwarded=new Request(request.url,{method:'POST',headers});
  const r=await executeBridge(remote,forwarded,target,path,'POST',new TextEncoder().encode(JSON.stringify(payload)));
  if(!r.ok)throw new FpError(r.status===401?401:409,'Izvor nije prihvatio postupak. Provjerite trenutno stanje, ovlasti i poslovna pravila prije ponavljanja.');
  let result:unknown;try{result=await r.json();}catch{result=null;}return {ok:true,result};
 }
 return withTenant(ctx.identity.id,async tx=>{
  await tx`select pg_advisory_xact_lock(hashtextextended('adminova.business:'||${project},0))`;
  const fingerprint=createHash('sha256').update(JSON.stringify({operation:action.code,data})).digest('hex');
  const [existing]=await tx`select result,operation,request_hash from adminpoint.business_operations where project_id=${project} and request_id=${body.requestId}`;if(existing){if(existing.operation!==action.code||existing.request_hash!==fingerprint)throw new FpError(409,'Identifikator postupka već je iskorišten s drugim podacima.');return existing.result;}
  const get=async(id:unknown,resource:string)=>{const [r]=await tx`select id,data from adminpoint.business_records where project_id=${project} and id=${String(id)} and resource=${resource} and not archived for update`;if(!r)throw new FpError(404,'Povezani zapis nije dostupan.');return r;};
  const insert=async(module:string,resource:string,value:Record<string,unknown>)=>{const [r]=await tx`insert into adminpoint.business_records(organization_id,project_id,module_code,resource,data,created_by) values(${ctx.project.organization_id},${project},${module},${resource},${tx.json(value as never)},${ctx.identity.id}) returning id`;return r.id;};
  let result:Record<string,unknown>={ok:true};
  if(action.code==='transition_order'){
   const order=await get(data.p_order,'orders');const graph:Record<string,string[]>={received:['quote_pending','cancelled'],quote_pending:['cancelled'],quote_sent:['cancelled'],deposit_pending:['cancelled'],ready:['in_progress','cancelled'],in_progress:['needs_info','work_done','cancelled'],needs_info:['in_progress','cancelled'],work_done:['final_pending','delivered'],delivered:['revision','completed'],revision:['in_progress']};
   if(!graph[order.data.status]?.includes(String(data.p_status)))throw new FpError(409,'Nedopušten prijelaz statusa.');
   if(data.p_status==='cancelled'&&Number(order.data.paid_cents||0)>0)throw new FpError(409,'Najprije riješite povrat uplate.');
   if(data.p_status==='delivered'&&(!order.data.total_cents||Number(order.data.paid_cents||0)<order.data.total_cents))throw new FpError(409,'Završna uplata nije potvrđena.');
   await tx`update adminpoint.business_records set data=data||${tx.json({status:data.p_status} as never)} where id=${order.id}`;
   await insert('orders','order_history',{order_id:order.id,status:data.p_status});
  }else if(['confirm_bank_payment','confirm_aircash_payment'].includes(action.code)){
   const order=await get(data.p_order,'orders'),paid=Number(order.data.paid_cents||0),amount=Number(data.p_amount),total=Number(order.data.total_cents||0);
   if(!total||paid+amount>total)throw new FpError(409,'Iznos prelazi preostalu vrijednost narudžbe.');
   const status=paid+amount>=total?'ready':order.data.status;
   const id=await insert('payments','payments',{order_id:order.id,provider:action.code==='confirm_bank_payment'?'bank':'aircash',amount_cents:amount,status:'succeeded',reference:data.p_reference});
   await tx`update adminpoint.business_records set data=data||${tx.json({paid_cents:paid+amount,status} as never)} where id=${order.id}`;result={ok:true,id};
  }else if(action.code==='save_service_packages'){
   const service=await get(data.p_service,'services'),packages=data.p_packages as Record<string,unknown>[];
   if(data.p_enabled&&!packages.some(p=>p.active))throw new FpError(409,'Uključite barem jedan paket ili isključite pakete.');
   const ids:string[]=[];for(const entry of packages){const id=String(entry.id||randomUUID());if(ids.includes(id))throw new FpError(409,'Paket se ponavlja.');ids.push(id);
    const [existing]=await tx`select id,data from adminpoint.business_records where project_id=${project} and id=${id} and resource='variants'`;
    if(existing&&existing.data.service_id!==service.id)throw new FpError(409,'Paket pripada drugoj usluzi.');
    const value={service_id:service.id,name:entry.name,description:entry.description||'',price_cents:entry.price_cents,period:entry.period||'one_time',active:!!entry.active};
    if(existing)await tx`update adminpoint.business_records set data=${tx.json(value as never)},archived=false where id=${id}`;
    else await tx`insert into adminpoint.business_records(id,organization_id,project_id,module_code,resource,data,created_by) values(${id},${ctx.project.organization_id},${project},'catalog','variants',${tx.json(value as never)},${ctx.identity.id})`;
   }
   await tx`update adminpoint.business_records set archived=true where project_id=${project} and resource='variants' and data->>'service_id'=${String(service.id)} and not archived and not(id=any(${ids}))`;
   await tx`update adminpoint.business_records set data=data||${tx.json({packages_enabled:!!data.p_enabled})} where id=${service.id}`;
  }else if(action.code==='send_message'){
   const order=await get(data.p_order,'orders');result={ok:true,id:await insert('communications','messages',{order_id:order.id,subject:order.data.name,body:data.p_body,internal:!!data.p_internal})};
  }else if(action.code==='reply_ticket'){
   const ticket=await get(data.p_ticket,'tickets');await insert('support','ticket_replies',{ticket_id:ticket.id,body:data.p_body});if(data.p_close)await tx`update adminpoint.business_records set data=data||'{"status":"closed"}'::jsonb where id=${ticket.id}`;
  }else if(action.code==='create_quote'){
   const order=await get(data.p_order,'orders');if(['completed','cancelled'].includes(order.data.status))throw new FpError(409,'Narudžba je zaključana.');
   const [version]=await tx`select count(*)::int+1 as value from adminpoint.business_records where project_id=${project} and resource='quotes' and data->>'order_id'=${String(order.id)}`;
   result={ok:true,id:await insert('invoices','quotes',{order_id:order.id,version:version.value,description:data.p_description,total_cents:data.p_total,expires_at:data.p_expires,due_at:data.p_due,split_enabled:!!data.p_split})};
   await tx`update adminpoint.business_records set data=data||'{"status":"quote_sent"}'::jsonb where id=${order.id}`;
  }else if(action.code==='complete_work_order'){
   const order=await get(data.work_order_id,'work_orders');if(!['nacrt','u radu'].includes(order.data.status))throw new FpError(409,'Nalog je već završen ili otkazan.');
   const bom=await get(order.data.bom_id,'boms'),quantity=Number(order.data.quantity),location=String(order.data.location_id);await get(location,'locations');
   const components=await tx`select data from adminpoint.business_records where project_id=${project} and resource='bom_lines' and data->>'bom_id'=${String(bom.id)} and not archived`;
   if(!components.length)throw new FpError(409,'Sastavnica nema komponente.');
   const required=new Map<string,number>();for(const c of components){const amount=(required.get(c.data.service_id)||0)+Number(c.data.quantity)*quantity;if(!Number.isSafeInteger(amount)||amount<=0)throw new FpError(400,'Količina komponenti prelazi siguran raspon. Razdijelite proizvodni nalog.');required.set(c.data.service_id,amount);}
   for(const [service,amount] of required){const [reference]=await tx`select adminpoint.business_reference_exists(${project},'services',${service}::uuid) as present`;if(!reference?.present)throw new FpError(409,'Komponenta nije dostupna u katalogu ovog projekta.');const [stock]=await tx`select coalesce(sum(case when data->>'direction'='ulaz' then (data->>'quantity')::bigint else -(data->>'quantity')::bigint end),0) as balance from adminpoint.business_records where project_id=${project} and resource='stock_movements' and data->>'service_id'=${service} and data->>'location_id'=${location} and not archived`;if(BigInt(stock.balance)<BigInt(amount))throw new FpError(409,'Nema dovoljno svih komponenti. Skladište nije promijenjeno.');}
   for(const [service,amount] of required)await insert('inventory','stock_movements',{service_id:service,location_id:location,direction:'izlaz',quantity:amount,reference:order.id});
   await insert('inventory','stock_movements',{service_id:bom.data.service_id,location_id:location,direction:'ulaz',quantity,reference:order.id});await tx`update adminpoint.business_records set data=data||'{"status":"dovršeno"}'::jsonb where id=${order.id}`;
  }else if(action.code==='run_automation'){
   const rules=await tx`select id from adminpoint.business_records where project_id=${project} and resource='automation_rules' and data->>'active'='true' and not archived`;
   const tasks=rules.length?await tx`select id,data from adminpoint.business_records where project_id=${project} and resource='tasks' and not archived and data->>'due_on'<=(current_timestamp at time zone 'Europe/Zagreb')::date::text and data->>'status' not in('dovršeno')`:[];
   let created=0;for(const task of tasks){const [notice]=await tx`insert into adminpoint.business_alerts(organization_id,project_id,record_id,recipient_id,message) values(${ctx.project.organization_id},${project},${task.id},${ctx.identity.id},${'Dospjeli zadatak: '+String(task.data.name)}) on conflict(project_id,record_id,recipient_id) do nothing returning id`;if(notice)created++;}result={ok:true,created};
  }else throw new FpError(409,'Ovaj postupak zahtijeva povezani i konfigurirani izvor.');
  await tx`insert into adminpoint.business_operations(organization_id,project_id,request_id,operation,module_code,result,actor_id,request_hash) values(${ctx.project.organization_id},${project},${body.requestId},${action.code},${action.module},${tx.json(result as never)},${ctx.identity.id},${fingerprint})`;
  return result;
 });
}
