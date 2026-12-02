import {z} from 'zod';
import operations from './formapoint-operations.json';
import {FpError} from './formapoint-client';
export const FP_SOURCE='https://heseilggogbtmqeuwlku.supabase.co';
export const FP_SITE='https://admin.formapoint.online';
export function bridgeOperation(target:string,path:string,method:string){
 if(!['GET','HEAD','POST','PATCH','PUT','DELETE'].includes(method)||!path.startsWith('/')||path.startsWith('//')||path.includes('\\')||/[\r\n#]/.test(path))throw new FpError(400,'Nepodržan zahtjev administracije.');
 const origin=target==='supabase'?FP_SOURCE:target==='site'?FP_SITE:null;if(!origin)throw new FpError(400,'Nepodržan izvor.');
 let decoded:string;try{decoded=decodeURIComponent(path.split('?')[0]);}catch{throw new FpError(400,'Neispravna putanja.');}
 if(decoded.split('/').some(piece=>piece==='.'||piece==='..'))throw new FpError(400,'Neispravna putanja.');
 const url=new URL(path,origin);if(url.origin!==origin)throw new FpError(400,'Nepodržan izvor.');
 const p=decodeURIComponent(url.pathname);if(p.includes('..')||p.includes('\\')||p.includes('%'))throw new FpError(400,'Neispravna putanja.');
 let allowed=false;
 if(target==='site')allowed=operations.siteApis.some(name=>p==='/api/'+name);
 else if(p==='/auth/v1/user')allowed=['GET','PUT'].includes(method);
 else if(p.startsWith('/rest/v1/rpc/'))allowed=method==='POST'&&operations.rpcs.includes(p.slice('/rest/v1/rpc/'.length));
 else if(p.startsWith('/rest/v1/'))allowed=operations.tables.includes(p.slice('/rest/v1/'.length))&&!['PUT'].includes(method);
 else if(p.startsWith('/functions/v1/'))allowed=method==='POST'&&operations.functions.includes(p.slice('/functions/v1/'.length));
 else if(p.startsWith('/storage/v1/object/')){
  const pieces=p.slice('/storage/v1/object/'.length).split('/');if(['sign','upload','public','authenticated'].includes(pieces[0])){const first=pieces.shift();if(first==='upload'&&pieces[0]==='sign')pieces.shift();}
  allowed=['payment-icons','payment-barcodes','promotion-images'].includes(pieces[0]);
 }
 if(!allowed)throw new FpError(403,'Ova operacija nije dio povezane FormaPoint administracije.');
 const limit=url.searchParams.get('limit');if(limit&&(!/^\d+$/.test(limit)||Number(limit)>1000))throw new FpError(400,'Prevelika stranica podataka.');
 return {url,method,mutating:!['GET','HEAD'].includes(method)};
}
export function chunkable(target:string,path:string,method:string){
 const op=bridgeOperation(target,path,method);return target==='supabase'&&['POST','PUT'].includes(method)&&(op.url.pathname==='/functions/v1/upload'||op.url.pathname==='/functions/v1/admin-tools'||op.url.pathname.startsWith('/storage/v1/object/'));
}

export function sanitizeBridgeUser(value:unknown){
 const user=z.object({id:z.string().uuid(),email:z.string(),created_at:z.string(),email_confirmed_at:z.string().nullable().optional()}).parse(value);
 return {...user,aud:'authenticated',role:'authenticated',is_anonymous:false,app_metadata:{},user_metadata:{}};
}
