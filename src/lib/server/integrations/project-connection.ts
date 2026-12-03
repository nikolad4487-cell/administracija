import 'server-only';
import {z} from 'zod';
import {withTenant} from '../tenant';
import {sealConnection,openConnection,connectionKeyReady} from './connection-crypto';
import {FormapointClient,FpError} from './formapoint-client';
import {fpHash} from './formapoint-context';
import {administrationIdentityAllowed} from '../administration-policy';
const credentials=z.object({access:z.string().min(1),refresh:z.string().min(1),expires:z.number().int().positive()});
const aad=(project:string,user:string)=>'adminova:formapoint:'+project+':'+user;
type Context={id:string;project:string;sid:string};
export async function savedConnection(ctx:Context,minValidityMs=60000){
 return withTenant(ctx.id,async tx=>{
  await tx`select pg_advisory_xact_lock(hashtextextended('adminova.connection:'||${ctx.project},0))`;
  let [row]=await tx`select id,remote_user_id,ciphertext,revision,enabled from adminpoint.project_connections where project_id=${ctx.project}`;
  if(!row?.enabled)return null;
  if(!connectionKeyReady())throw new FpError(503,'Projektno povezivanje čeka sigurnosnu konfiguraciju poslužitelja.');
  let secret;try{secret=credentials.parse(openConnection(row.ciphertext,aad(ctx.project,row.remote_user_id)));}catch{throw new FpError(503,'Projektno povezivanje nije moguće otvoriti. Potrebna je provjera konfiguracije.');}
  if(secret.expires<Date.now()+minValidityMs){
   const fresh=await new FormapointClient().renew(secret.refresh);if(fresh.userId!==row.remote_user_id)throw new FpError(403,'Identitet povezivanja je promijenjen.');
   secret={access:fresh.token,refresh:fresh.refreshToken,expires:Date.now()+fresh.seconds*1000};
   [row]=await tx`select * from adminpoint.refresh_project_connection(${ctx.project},${row.id},${row.revision},${sealConnection(secret,aad(ctx.project,row.remote_user_id))})`;
  }
  return {token:secret.access,remoteUser:row.remote_user_id,expires:new Date(secret.expires),id:row.id,revision:row.revision,registryToken:fpHash(secret.access+':'+ctx.id+':'+ctx.sid+':'+row.id+':'+row.revision)};
 });
}
export async function configureConnection(ctx:Context,email:string,password:string){
 if(!administrationIdentityAllowed(email))throw new FpError(403,'Za FormaPoint povezivanje koristite admin@formapoint.online. Adresa info@ služi za poslovnu poštu.');
 if(!connectionKeyReady())throw new FpError(503,'Administrator treba postaviti INTEGRATION_ENCRYPTION_KEY na poslužitelju prije projektnog povezivanja.');
 const client=new FormapointClient(),connected=await client.connect(email,password);if(!connected.refreshToken){await client.disconnect(connected.token).catch(()=>{});throw new FpError(409,'Izvor nije omogućio trajno povezivanje.');}
 let saved=false;try{
  const secret={access:connected.token,refresh:connected.refreshToken,expires:Date.now()+connected.seconds*1000};
  await withTenant(ctx.id,async tx=>{
   await tx`select pg_advisory_xact_lock(hashtextextended('adminova.connection:'||${ctx.project},0))`;
   const [project]=await tx`select organization_id from adminpoint.projects where id=${ctx.project}`;
   await tx`insert into adminpoint.project_connections(organization_id,project_id,provider,source_origin,remote_user_id,ciphertext,configured_by) values(${project.organization_id},${ctx.project},'formapoint','https://heseilggogbtmqeuwlku.supabase.co',${connected.userId},${sealConnection(secret,aad(ctx.project,connected.userId))},${ctx.id}) on conflict(project_id) do update set remote_user_id=excluded.remote_user_id,ciphertext=excluded.ciphertext,enabled=true,configured_by=excluded.configured_by,connected_at=clock_timestamp()`;
  });saved=true;return {ok:true};
 }finally{if(!saved)await client.disconnect(connected.token).catch(()=>{});}
}
export async function connectionStillEnabled(ctx:Context,id:string){return withTenant(ctx.id,async tx=>{const [row]=await tx`select id from adminpoint.project_connections where id=${id} and project_id=${ctx.project} and enabled`;return !!row;});}
