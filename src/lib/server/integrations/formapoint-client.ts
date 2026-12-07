import {z} from 'zod';
import {administrationIdentityAllowed} from '../administration-policy';
import configuration from './formapoint-public.json';
import {fpResources,remoteUser,hasSourceMfa,type FpResource} from './formapoint-policy';
export class FpError extends Error{constructor(public status:number,message:string,public reason?:'connection_required'){super(message);}}
const session=z.object({access_token:z.string().min(1).max(3600),refresh_token:z.string().min(1).max(3600).optional(),expires_in:z.number().int().positive().max(86400)});
const scalar=z.union([z.string().max(5000),z.number().finite(),z.boolean(),z.null()]);
// Public publishable configuration copied from the user's FormaPoint repository, never a service-role key.
export class FormapointClient{
 constructor(private transport:typeof fetch=fetch){
  if(configuration.url!=='https://heseilggogbtmqeuwlku.supabase.co')throw new FpError(503,'Nepodržan izvor FormaPointa.');
  let publicKey=configuration.publishableKey.startsWith('sb_publishable_');
  if(!publicKey)try{publicKey=JSON.parse(Buffer.from(configuration.publishableKey.split('.')[1],'base64url').toString('utf8')).role==='anon';}catch{}
  if(!publicKey)throw new FpError(503,'Potreban je javni ključ izvora.');
 }
 private async request(path:string,token?:string,body?:object){
  const url=new URL(path,configuration.url);if(url.origin!==configuration.url||url.protocol!=='https:')throw new FpError(503,'Neispravna konfiguracija izvora.');
  const r=await this.transport(url,{method:body?'POST':'GET',headers:{apikey:configuration.publishableKey,...(token?{authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw new FpError(r.status===429?429:r.status===401||r.status===400&&url.pathname==='/auth/v1/token'?401:r.status===403?403:503,'FormaPoint nije potvrdio pristup. Provjerite račun, ovlasti i dostupnost.');
  const reader=r.body?.getReader();if(!reader)throw new FpError(503,'Izvor nije vratio podatke.');const parts:Uint8Array[]=[];let size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>1024*1024){await reader.cancel();throw new FpError(503,'Odgovor izvora je prevelik.');}parts.push(value);}}finally{reader.releaseLock();}
  const bytes=new Uint8Array(size);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length;}
  try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw new FpError(503,'Format odgovora izvora nije podržan.');}
 }
 async administrator(token:string){
  const verifiedUser=await this.request('/auth/v1/user',token);
  if(!administrationIdentityAllowed(verifiedUser.email))throw new FpError(403,'Poslovni poštanski račun nema pristup administraciji. Povežite administratorski račun.');
  const user=remoteUser.parse(verifiedUser);
  if(!hasSourceMfa(user,token))throw new FpError(403,'FormaPoint račun zahtijeva MFA. Povezivanje tog računa još nije podržano.');
  const query=new URLSearchParams({select:'role',user_id:'eq.'+user.id,role:'eq.ADMIN',limit:'1'});
  const roles=z.array(z.object({role:z.literal('ADMIN')})).max(1).parse(await this.request('/rest/v1/user_roles?'+query,token));
  if(!roles.length)throw new FpError(403,'Potreban je FormaPoint administratorski račun.');return user.id;
 }
 async connect(email:string,password:string){
  const data=session.parse(await this.request('/auth/v1/token?grant_type=password',undefined,{email,password}));
  try{const userId=await this.administrator(data.access_token);return {token:data.access_token,refreshToken:data.refresh_token,userId,seconds:Math.min(data.expires_in,3600)};}catch(error){try{await this.disconnect(data.access_token);}catch{}throw error;}
 }
 async renew(refreshToken:string){
  const data=session.parse(await this.request('/auth/v1/token?grant_type=refresh_token',undefined,{refresh_token:refreshToken}));
  if(!data.refresh_token)throw new FpError(409,'Povezivanje treba ponovno odobriti.');
  const userId=await this.administrator(data.access_token);return {token:data.access_token,refreshToken:data.refresh_token,userId,seconds:Math.min(data.expires_in,3600)};
 }
 async read(token:string,kind:FpResource,offset:number){
  const spec=fpResources[kind],keys=Object.keys(spec.fields),query=new URLSearchParams({select:keys.join(','),order:'id.asc',limit:'26',offset:String(offset)});
  const rows=z.array(z.record(z.string(),scalar)).max(26).parse(await this.request('/rest/v1/'+spec.table+'?'+query,token));
  // Project only explicit columns even if upstream returns additional fields.
  return {title:spec.title,columns:spec.fields,rows:rows.slice(0,25).map(row=>Object.fromEntries(keys.map(key=>[key,row[key]??null]))),nextOffset:rows.length>25&&offset+25<=10000?offset+25:null};
 }
 async portfolio(token:string,body:object){return this.request('/functions/v1/admin-tools',token,body);}
 async disconnect(token:string){
  const url=new URL('/auth/v1/logout?scope=local',configuration.url);
  const r=await this.transport(url,{method:'POST',headers:{apikey:configuration.publishableKey,authorization:'Bearer '+token},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});return r.ok;
 }
}
