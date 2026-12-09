import 'server-only';
import type postgres from 'postgres';
import {z} from 'zod';
import {InputError} from '../request-json';
import {requestIdentity} from '../request-identity';
import {withTenant} from '../tenant';
import {scopedProject} from '../project-scope';
import {formapointResource,sourceAliases,FORMAPOINT_LEGAL_PAGE_SLUGS} from '../../business/formapoint-contracts';
import {resourceByCode,type Resource} from '../../business/catalog';
import {parseRecord} from '../../business/validation';
import {FpError} from '../integrations/formapoint-client';
import {fullContext,executeBridge} from '../integrations/formapoint-bridge';
export const businessJson=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
export async function moduleContext(request:Request,projectId:string,module:string,writing=false){
 const id=z.string().uuid().parse(projectId);
 const identity=await requestIdentity(request,writing);if(!identity)throw new FpError(401,'Potrebna je prijava.');
 const project=await withTenant(identity.id,async tx=>{
  const p=await scopedProject(tx,request,id) as {id:string;organization_id:string;mode:string}|undefined;if(!p)throw new FpError(404,'Projekt nije dostupan.');
  const [rights]=await tx`select adminpoint.business_allowed(${p.organization_id},${p.id},${module},${writing}) as allowed,adminpoint.business_allowed(${p.organization_id},${p.id},${module},true) as manage,adminpoint.allowed(${p.organization_id},${p.id},'project.manage') as administrator`;
  if(!rights.allowed)throw new FpError(404,'Modul nije uključen ili nemate potrebne ovlasti.');
  const [binding]=await tx`select provider from adminpoint.business_providers where project_id=${p.id} and module_code=${module}`;
  return {...p,canWrite:!!rights.manage,administrator:!!rights.administrator,provider:binding?.provider==='formapoint'?'formapoint':'adminova'};
 });return {identity,project};
}
export async function businessContext(request:Request,projectId:string,resourceCode:string,writing=false){
 let resource=resourceByCode(resourceCode);if(!resource)throw new FpError(404,'Područje ne postoji.');
 const ctx=await moduleContext(request,projectId,resource.module,writing);if(resource.source&&ctx.project.provider==='formapoint')resource=formapointResource(resource);if(resource.code==='employee_requests'&&!ctx.project.administrator)resource={...resource,fields:resource.fields.filter(f=>f.key!=='employee_id')};return {...ctx,project:{...ctx.project,provider:resource.source?ctx.project.provider:'adminova'},resource};
}
export function businessFailure(error:unknown){
 if(error instanceof InputError)return businessJson({error:error.message},error.status);
 if(error instanceof FpError)return businessJson({error:error.message,...(error.reason?{code:error.reason}:{})},error.status);
 if(error instanceof z.ZodError)return businessJson({error:'Provjerite obavezna polja, vrste podataka i dopuštene vrijednosti.'},400);
 if(error&&typeof error==='object'&&'code'in error){if(error.code==='42501')return businessJson({error:'Nemate ovlast za ovaj poslovni postupak.'},403);if(error.code==='23505')return businessJson({error:'Zapis s tom oznakom već postoji.'},409);if(['23514','23503','22023'].includes(String(error.code)))return businessJson({error:'Promjena krši pravilo zapisa ili zaključanog dokumenta.'},409);}
 return businessJson({error:'Promjena nije potvrđena. Osvježite podatke prije ponavljanja.'},503);
}
const aliases=sourceAliases;
export function sourceData(resource:Resource,data:Record<string,unknown>,reverse=false){
 const map=aliases[resource.code]||{};if(reverse&&resource.code==='contacts')data={...data,name:[data.first_name,data.last_name].filter(Boolean).join(' ')||data.email||'Korisnik'};return Object.fromEntries(Object.entries(data).map(([k,v])=>[reverse?Object.keys(map).find(key=>map[key]===k)||k:map[k]||k,v]));
}
export async function listRecords(request:Request,project:string,code:string){
 const ctx=await businessContext(request,project,code),url=new URL(request.url),offset=z.coerce.number().int().min(0).max(100000).parse(url.searchParams.get('offset')||0),query=(url.searchParams.get('q')||'').trim().slice(0,100),archiveView=z.enum(['0','1']).parse(url.searchParams.get('archived')||'0')==='1';
 const item=url.searchParams.get('item');if(item&&!z.uuid().safeParse(item).success&&!(ctx.project.provider==='formapoint'&&ctx.resource.singleton&&item==='true'))throw new FpError(400,'Neispravan zapis.');
 const relation=url.searchParams.get('relation'),parent=url.searchParams.get('record');if(relation&&(!ctx.resource.fields.some(f=>f.key===relation&&f.reference)||!z.uuid().safeParse(parent).success))throw new FpError(400,'Nepodržana poveznica pretrage.');
 if(ctx.project.provider==='formapoint'){
  if(archiveView)throw new FpError(400,'Arhiva izvornika vodi se prema njegovim pravilima.');
  const remote=await fullContext(request,project),params=new URLSearchParams({select:item?'*':[...new Set(['id',...ctx.resource.columns.map(k=>aliases[ctx.resource.code]?.[k]||k)])].join(','),limit:'51',offset:String(offset),order:ctx.resource.singleton?'id.asc':'id.asc'});
  if(item)params.set('id','eq.'+item);
  if(relation&&parent)params.set(aliases[ctx.resource.code]?.[relation]||relation,'eq.'+parent);if(ctx.resource.code==='variants')params.set('archived','eq.false');
  const searchField=ctx.resource.fields.find(f=>f.kind==='text');if(query&&searchField)params.set(aliases[ctx.resource.code]?.[searchField.key]||searchField.key,'ilike.%'+query.replaceAll('\\','\\\\').replaceAll('%','\\%').replaceAll('_','\\_')+'%');
  if(ctx.resource.code==='brand_identity'){params.set('select','id,platform_name');params.set('id','eq.true');}
  const userRpc=ctx.resource.source==='@admin_users',rpc=userRpc&&!item;if(userRpc&&item)params.set('select','id,first_name,last_name,phone,created_at');const path=rpc?'/rest/v1/rpc/admin_users':'/rest/v1/'+(userRpc?'profiles':ctx.resource.source)+'?'+params;
  const headers=new Headers(request.headers);headers.set('Content-Type','application/json');const forwarded=new Request(request.url,{method:rpc?'POST':'GET',headers});
  const r=await executeBridge(remote,forwarded,'supabase',path,rpc?'POST':'GET',rpc?new TextEncoder().encode(JSON.stringify({p_search:query,p_limit:51,p_offset:offset})):undefined,ctx.resource.module);if(!r.ok)throw new FpError(r.status===401?401:503,'Podatci izvora nisu dostupni.');
  const rows=z.array(z.record(z.string(),z.unknown())).parse(await r.json());
  const publicRow=(row:Record<string,unknown>)=>{const normalized=sourceData(ctx.resource,row,true);if(ctx.resource.code==='orders'&&normalized.checkout_details){normalized.checkout_details=Object.fromEntries(Object.entries(typeof normalized.checkout_details==='object'&&!Array.isArray(normalized.checkout_details)?normalized.checkout_details:{}).filter(([key,value])=>['guest_name','guest_email','course','school','mentor','student','year','place'].includes(key)&&typeof value==='string').map(([key,value])=>[key,String(value).slice(0,2000)]));}const keys=new Set(['id','created_at','updated_at',...ctx.resource.fields.map(f=>f.key),...(ctx.resource.readFields||[]).map(f=>f.key),...ctx.resource.columns]);return {...Object.fromEntries(Object.entries(normalized).filter(([key])=>keys.has(key))),id:String(row.id)};};
  return {resource:ctx.resource,rows:rows.slice(0,50).map(row=>publicRow(row)),nextOffset:rows.length>50?offset+50:null,provider:'formapoint',canWrite:ctx.project.canWrite};
 }
 const rows=await withTenant(ctx.identity.id,tx=>tx`select id,data,revision,created_at,updated_at from adminpoint.business_records where project_id=${project} and module_code=${ctx.resource.module} and resource=${code} and archived=${archiveView} and (${item??null}::uuid is null or id=${item??null}::uuid) and (${relation??null}::text is null or data->>${relation??''}=${parent??''}) and (${query}='' or data::text ilike ${'%'+query.replaceAll('%','\\%').replaceAll('_','\\_')+'%'}) order by created_at desc,id limit 51 offset ${offset}`);
 return {resource:{...ctx.resource,create:ctx.resource.localCreate??ctx.resource.create},rows:rows.slice(0,50).map(row=>({...row.data,id:row.id,revision:row.revision,created_at:row.created_at,updated_at:row.updated_at})),nextOffset:rows.length>50?offset+50:null,provider:'adminova',canWrite:ctx.project.canWrite};
}
async function verifyExternalReferences(request:Request,project:string,spec:Resource,data:Record<string,unknown>){
 const verified:{resource:string;module:string;id:string}[]=[];
 for(const field of spec.fields){if(!field.reference||!data[field.key])continue;
  const target=await businessContext(request,project,field.reference);if(target.project.provider!=='formapoint')continue;
  const url=new URL(request.url);url.search=new URLSearchParams({resource:field.reference,item:String(data[field.key])}).toString();
  const result=await listRecords(new Request(url,{headers:request.headers}),project,field.reference);
  if(!result.rows.some(row=>row.id===String(data[field.key])))throw new FpError(409,'Povezani zapis nije potvrđen u izvoru ovog projekta.');
  verified.push({resource:field.reference,module:target.resource.module,id:String(data[field.key])});
 }
 return verified;
}
export async function validateRelations(tx:postgres.TransactionSql,project:string,resource:Resource,data:Record<string,unknown>){
 for(const field of resource.fields){if(field.reference&&data[field.key]){const related=resourceByCode(field.reference);if(!related)throw new FpError(400,'Nepodržana poveznica.');const [parent]=await tx`select adminpoint.business_reference_exists(${project},${related.code},${String(data[field.key])}::uuid) as present`;if(!parent?.present)throw new FpError(409,'Povezani zapis nije dostupan u ovom projektu.');}}
 for(const [field,parentResource] of [['journal_id','journals'],['invoice_id','invoices']] as const){if(data[field]){const [parent]=await tx`select data from adminpoint.business_records where id=${String(data[field])} and project_id=${project} and resource=${parentResource}`;if(parent&&['izdan','plaćen','storniran','proknjiženo'].includes(parent.data.status))throw new FpError(409,'Stavke izdanog dokumenta su zaključane.');}}
}
export async function mutateRecord(request:Request,project:string,body:unknown):Promise<{ok:boolean;id?:string;revision?:number}>{
 const input=z.object({resource:z.string(),action:z.enum(['create','update','archive','restore']),id:z.union([z.uuid(),z.literal('true')]).optional(),revision:z.number().int().positive().optional(),legalPublicationConfirmed:z.boolean().optional(),data:z.record(z.string(),z.unknown()).optional()}).strict().parse(body);
 const ctx=await businessContext(request,project,input.resource,true),spec=ctx.resource;
 const source=ctx.project.provider==='formapoint';if(source&&input.action==='restore')throw new FpError(409,'Izvor upravlja vlastitim pravilima uklanjanja i povratka zapisa.');
 if(!source&&input.id)z.uuid().parse(input.id);
 const canCreate=source?spec.create:spec.localCreate??spec.create;
 if(input.action==='create'&&canCreate===false||input.action==='update'&&spec.edit===false||['archive','restore'].includes(input.action)&&spec.archive===false)throw new FpError(409,'Ova se evidencija mijenja kroz pripadajući poslovni postupak.');
 if(input.action!=='create'&&!input.id)throw new FpError(400,'Odaberite zapis.');
 let data:Record<string,unknown>={};if(['create','update'].includes(input.action)){try{data=parseRecord(spec,input.data);}catch(error){if(error instanceof z.ZodError)throw error;throw new FpError(400,error instanceof Error?error.message:'Provjerite podatke.');}}
 if(source){
  if(input.action==='archive'){const [ref]=await withTenant(ctx.identity.id,tx=>tx`select adminpoint.business_reference_in_use(${project},${spec.code},${input.id!}::uuid) as used`);if(ref?.used)throw new FpError(409,'Zapis koriste drugi moduli u AdmiNovi. Umjesto uklanjanja isključite njegovu aktivnost.');}
  const remote=await fullContext(request,project);let method='POST',path='/rest/v1/'+spec.source,payload:unknown=sourceData(spec,data);
  if(spec.code==='pages'&&FORMAPOINT_LEGAL_PAGE_SLUGS.includes(String(data.slug||'') as typeof FORMAPOINT_LEGAL_PAGE_SLUGS[number])&&data.published){
   if(!input.legalPublicationConfirmed)throw new FpError(409,'Za objavu ove pravne stranice potvrdite izričito odobrenje administratora.');
   payload={...(payload as Record<string,unknown>),approved_by:remote.registry.remote_user_id};
  }
  if(input.action==='update'){method='PATCH';path+='?id=eq.'+(spec.singleton?'true':input.id);}
  if(input.action==='archive'){
   if(spec.code==='services'||spec.code==='categories'){path='/rest/v1/rpc/'+(spec.code==='services'?'admin_delete_service':'admin_delete_category');payload=spec.code==='services'?{p_service:input.id}:{p_category:input.id};}
   else{method='DELETE';path+='?id=eq.'+(spec.singleton?'true':input.id);payload=undefined;}
  }
  const headers=new Headers(request.headers);headers.set('Content-Type','application/json');headers.set('Prefer','return=representation');const forwarded=new Request(request.url,{method,headers});
  const r=await executeBridge(remote,forwarded,'supabase',path,method,payload===undefined?undefined:new TextEncoder().encode(JSON.stringify(payload)));
  if(!r.ok)throw new FpError(r.status===401?401:409,'Izvor nije prihvatio promjenu. Provjerite obavezna polja, poslovna pravila i ovlasti.');
  return {ok:true};
 }
 if(new TextEncoder().encode(JSON.stringify(data)).length>65536)throw new FpError(413,'Zapis prelazi ograničenje od 64 KiB. Podijelite sadržaj na manje zapise.');
 const references=['create','update'].includes(input.action)?await verifyExternalReferences(request,project,spec,data):[];
 return withTenant(ctx.identity.id,async tx=>{
  await tx`select pg_advisory_xact_lock(hashtextextended('adminova.business:'||${project},0))`;
  for(const ref of references)await tx`insert into adminpoint.business_external_references(organization_id,project_id,resource,module_code,external_id,provider) values(${ctx.project.organization_id},${project},${ref.resource},${ref.module},${ref.id},'formapoint') on conflict(project_id,resource,external_id) do update set verified_at=clock_timestamp()`;
  let previous:Record<string,unknown>|null=null,wasArchived=false;
  if(input.id){const [row]=await tx`select data,revision,archived from adminpoint.business_records where project_id=${project} and id=${input.id} and resource=${spec.code} and (${input.action==='restore'} or not archived) for update`;if(!row)throw new FpError(404,'Zapis nije dostupan.');if(input.revision!==row.revision)throw new FpError(409,'Zapis je netko promijenio. Osvježite ga prije spremanja.');previous=row.data;wasArchived=!!row.archived;}
  if(previous)await validateRelations(tx,project,spec,previous);
  if(input.action==='restore'){if(!wasArchived)throw new FpError(409,'Zapis više nije u arhivi.');await tx`update adminpoint.business_records set archived=false where project_id=${project} and id=${input.id!}`;return {ok:true};}
  if(input.action==='archive'){
   const [referring]=await tx`select adminpoint.business_reference_in_use(${project},${spec.code},${input.id!}::uuid) as used`;if(referring?.used)throw new FpError(409,'Zapis koriste drugi zapisi. Najprije uklonite njihove poveznice.');
   await tx`update adminpoint.business_records set archived=true where project_id=${project} and id=${input.id!}`;return {ok:true};
  }
  if(spec.code==='employee_requests'&&!ctx.project.administrator){const [own]=await tx`select adminpoint.portal_employee(${project}) as id`;if(!own?.id)throw new FpError(409,'Administrator treba povezati vaš račun sa zaposlenikom.');data.employee_id=own.id;}
  await validateRelations(tx,project,spec,data);
  if(spec.code==='orders'&&input.action==='create'&&data.status!=='received')throw new FpError(409,'Nova narudžba počinje statusom Zaprimljeno.');
  if(spec.code==='journals'&&data.status==='proknjiženo'){
   if(!input.id)throw new FpError(409,'Najprije spremite nacrt i unesite stavke.');
   const [balance]=await tx`select count(*)::int as count,coalesce(sum((data->>'debit_cents')::bigint),0) as debit,coalesce(sum((data->>'credit_cents')::bigint),0) as credit from adminpoint.business_records where project_id=${project} and resource='journal_lines' and data->>'journal_id'=${input.id} and not archived`;
   if(balance.count<2||BigInt(balance.debit)<=0n||balance.debit!==balance.credit)throw new FpError(409,'Temeljnica mora imati najmanje dvije stavke s jednakim pozitivnim dugovnim i potražnim zbrojem.');
  }
  if(spec.code==='stock_movements'&&data.direction==='izlaz'){
   const [stock]=await tx`select coalesce(sum(case when data->>'direction'='ulaz' then (data->>'quantity')::bigint else -(data->>'quantity')::bigint end),0) as balance from adminpoint.business_records where project_id=${project} and resource='stock_movements' and data->>'service_id'=${String(data.service_id)} and data->>'location_id'=${String(data.location_id)} and not archived`;
   if(BigInt(stock.balance)<BigInt(Number(data.quantity)))throw new FpError(409,'Na ovoj lokaciji nema dovoljno zalihe.');
  }
  if(spec.code==='invoices'&&data.status!=='nacrt'){
   if(!input.id)throw new FpError(409,'Najprije spremite nacrt dokumenta i stavke.');
   const [items]=await tx`select count(*)::int as count from adminpoint.business_records where project_id=${project} and resource='invoice_lines' and data->>'invoice_id'=${input.id} and not archived`;
   if(!items.count)throw new FpError(409,'Dokument treba imati barem jednu stavku.');
  }
  if(spec.code==='work_orders'&&data.status==='dovršeno'&&previous?.status!=='dovršeno')throw new FpError(409,'Završetak proizvodnje zahtijeva potvrdu utroška i ulaza gotovog proizvoda.');
  if(input.action==='create'){const [row]=await tx`insert into adminpoint.business_records(organization_id,project_id,module_code,resource,data,created_by) values(${ctx.project.organization_id},${project},${spec.module},${spec.code},${tx.json(data as never)},${ctx.identity.id}) returning id,revision`;return {ok:true,...row};}
  const [row]=await tx`update adminpoint.business_records set data=data||${tx.json(data as never)} where id=${input.id!} and project_id=${project} returning id,revision`;return {ok:true,...row};
 });
}
