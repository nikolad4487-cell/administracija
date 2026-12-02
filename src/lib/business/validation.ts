import {z} from 'zod';
import type {Field,Resource} from './catalog';
export function fieldSchema(field:Field){
 let value:z.ZodType;
 switch(field.kind){
  case 'boolean':value=z.boolean();break;
  case 'references':value=z.array(z.uuid()).max(1000);break;
  case 'collection':value=z.array(z.object(Object.fromEntries((field.fields||[]).map(f=>[f.key,fieldSchema(f)]))).strict()).max(100);break;
  case 'id':value=z.uuid();break;
  case 'decimal':value=z.number().finite().min(field.min??0).max(field.max??100000000);break;
  case 'integer':case 'money':case 'discount':value=z.number().int().min(field.min??0).max(field.max??100000000);break;
  case 'email':value=z.email().max(254);break;
  case 'url':value=z.url().max(2000).refine(v=>{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password;},'Potrebna je HTTPS poveznica.');break;
  case 'reference':value=z.string().uuid();break;
  case 'date':value=z.iso.date();break;
  case 'datetime':value=z.iso.datetime({offset:true});break;
  case 'select':value=z.string().refine(v=>field.options?.includes(v)??false);break;
  case 'lines':value=z.array(z.string().max(500)).max(100);break;
  default:value=z.string().trim().min(field.required?1:0).max(field.max??(field.kind==='textarea'?10000:500));
 }
 return field.required?value:value.nullable().optional();
}
export function recordSchema(resource:Resource){return z.object(Object.fromEntries(resource.fields.map(f=>[f.key,fieldSchema(f)]))).strict();}
export function parseRecord(resource:Resource,value:unknown){
 const data=recordSchema(resource).parse(value) as Record<string,unknown>;
 const start=data.starts_on??data.starts_at,end=data.ends_on??data.ends_at;
 if(start&&end&&new Date(String(end)).getTime()<new Date(String(start)).getTime())throw new z.ZodError([{code:'custom',path:[data.ends_at?'ends_at':'ends_on'],message:'Završetak ne smije prethoditi početku.'}]);
 if(resource.code==='coupons'&&data.kind==='percent'&&Number(data.value)>100)throw Error('Postotak popusta ne smije biti veći od 100.');
 if(resource.code==='employees'&&data.user_id)z.uuid().parse(data.user_id);
 if(resource.code==='journal_lines'){
  const debit=Number(data.debit_cents||0),credit=Number(data.credit_cents||0);
  if((debit>0)===(credit>0))throw Error('Stavka treba imati iznos samo na dugovnoj ili potražnoj strani.');
 }
 return data;
}
export function euroCents(value:string){
 if(!/^\d{1,7}([.,]\d{1,2})?$/.test(value.trim()))throw Error('Unesite iznos s najviše dvije decimale.');
 const [whole,fraction='']=value.trim().replace(',','.').split('.');const cents=Number(whole)*100+Number(fraction.padEnd(2,'0'));
 if(!Number.isSafeInteger(cents))throw Error('Iznos je prevelik.');return cents;
}
