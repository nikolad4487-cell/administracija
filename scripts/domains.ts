import postgres from 'postgres';
import {databaseTls} from '../src/lib/server/database-tls.mjs';
import { resolveTxt } from 'node:dns/promises';
import { normalizeHostname, hasVerification } from '../src/lib/server/domains';
import { z } from 'zod';
async function main() {
// Privileged operator CLI, not a publicly callable endpoint. Never use untrusted argv in SQL.
const [action,rawHost,org,project]=process.argv.slice(2);
const hostname=normalizeHostname(rawHost||'');
if(!['add','status','activate','deactivate'].includes(action)) throw new Error('Radnje: add, status, activate, deactivate');
if(!process.env.DATABASE_URL) throw new Error('Nedostaje DATABASE_URL.');
const sql=postgres(process.env.DATABASE_URL,{max:1,ssl:databaseTls(process.env.DATABASE_URL),onnotice:()=>{}});
try {
 if(action==='add') {
  const organization=z.string().uuid().parse(org), projectId=z.string().uuid().parse(project);
  await sql`insert into adminpoint.domains(organization_id,project_id,hostname) values(${organization},${projectId},${hostname})`;
 }
 const [domain]=await sql`select * from adminpoint.domains where hostname=${hostname}`;
 if(!domain) throw new Error('Domena nije pronađena.');
 if(action==='activate') {
  const records=await resolveTxt('_adminpoint.'+hostname);
  if(!hasVerification(records,domain.verification_token)) throw new Error('DNS verifikacija nije uspjela.');
  const changed=await sql`update adminpoint.domains set verified_at=now(),active=true where id=${domain.id} and verification_token=${domain.verification_token} returning id`;
  if(changed.length!==1) throw new Error('verification_revoked');
 }
 if(action==='deactivate') await sql`update adminpoint.domains set active=false,verified_at=null,verification_token=replace(gen_random_uuid()::text || gen_random_uuid()::text,'-','') where id=${domain.id}`;
 const [state]=await sql`select hostname,active,verified_at,verification_token from adminpoint.domains where id=${domain.id}`;
 console.log(JSON.stringify({hostname:state.hostname,active:state.active,verified_at:state.verified_at}));
 if(['add','deactivate'].includes(action)) console.log(`TXT _adminpoint.${hostname}: adminpoint-verification=${state.verification_token}`);
} catch {console.error('Upravljanje domenom nije uspjelo. Provjerite DNS, identifikatore i ovlasti operatora.');process.exitCode=1;}
finally {await sql.end();}
}
main().catch(()=>{ console.error("Neispravni argumenti ili konfiguracija."); process.exitCode=1; });
