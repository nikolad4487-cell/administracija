import 'server-only';
import {createHash} from 'node:crypto';
import {z} from 'zod';
import {businessContext} from './records';
import {parseContactsCsv} from '../../business/contacts-csv';
import {withTenant} from '../tenant';
import {FpError} from '../integrations/formapoint-client';
export async function importContacts(request:Request,project:string,body:unknown){
 const input=z.object({text:z.string().min(1).max(262144),duplicates:z.enum(['skip','reject','allow']),requestId:z.uuid()}).strict().parse(body),ctx=await businessContext(request,project,'contacts',true);
 if(ctx.project.provider!=='adminova')throw new FpError(409,'Korisnici povezanog sustava upravljaju se njegovim postupcima i pozivnicama.');
 let records:Record<string,unknown>[];try{records=parseContactsCsv(input.text);}catch(e){throw new FpError(400,e instanceof Error?e.message:'Provjerite CSV.');}
 const fingerprint=createHash('sha256').update(JSON.stringify({records,duplicates:input.duplicates})).digest('hex');
 return withTenant(ctx.identity.id,async tx=>{
  await tx`select pg_advisory_xact_lock(hashtextextended('adminova.business:'||${project},0))`;
  const [previous]=await tx`select operation,request_hash,result from adminpoint.business_operations where project_id=${project} and request_id=${input.requestId}`;
  if(previous){if(previous.operation!=='import_contacts'||previous.request_hash!==fingerprint)throw new FpError(409,'Identifikator uvoza već je iskorišten s drugim podacima.');return previous.result;}
  let created=0,skipped=0,possibleDuplicates=0;
  for(const [index,data] of records.entries()){
   const email=String(data.email||'').trim().toLowerCase(),tax=String(data.tax_id||'').replace(/\s/g,''),phone=String(data.phone||'').replace(/\D/g,'');
   const duplicate=await tx`select id from adminpoint.business_records where project_id=${project} and resource='contacts' and not archived and ((${email}<>'' and lower(trim(data->>'email'))=${email}) or (${tax}<>'' and regexp_replace(data->>'tax_id','[[:space:]]','','g')=${tax}) or (${phone}<>'' and regexp_replace(data->>'phone','[^0-9]','','g')=${phone})) limit 1`;
   if(duplicate.length){possibleDuplicates++;if(input.duplicates==='reject')throw new FpError(409,`Redak ${index+2}: mogući duplikat postojećeg kontakta. Uvoz nije spremljen.`);if(input.duplicates==='skip'){skipped++;continue;}}
   await tx`insert into adminpoint.business_records(organization_id,project_id,module_code,resource,data,created_by) values(${ctx.project.organization_id},${project},'clients','contacts',${tx.json(data as never)},${ctx.identity.id})`;created++;
  }
  const result={ok:true,created,skipped,possibleDuplicates};await tx`insert into adminpoint.business_operations(organization_id,project_id,request_id,operation,module_code,result,actor_id,request_hash) values(${ctx.project.organization_id},${project},${input.requestId},'import_contacts','clients',${tx.json(result)},${ctx.identity.id},${fingerprint})`;return result;
 });
}
