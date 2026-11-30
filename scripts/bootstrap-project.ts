import postgres from 'postgres';
import {databaseTls} from '../src/lib/server/database-tls.mjs';
import { z } from 'zod';
async function main() {
// Controlled operator operation. No public registration can run this command.
const [userId,organizationName,projectName]=process.argv.slice(2);
const user=z.string().uuid().parse(userId);
const name=z.string().min(1).max(200).parse(organizationName);
const project=z.string().min(1).max(200).parse(projectName);
if(!process.env.DATABASE_URL) throw new Error('Nedostaje DATABASE_URL.');
const sql=postgres(process.env.DATABASE_URL,{max:1,ssl:databaseTls(process.env.DATABASE_URL),onnotice:()=>{}});
try {
 await sql.begin(async tx=>{
  await tx`insert into adminpoint.profiles(id,display_name) values(${user},'Administrator') on conflict(id) do nothing`;
  const [org]=await tx`insert into adminpoint.organizations(name) values(${name}) returning id`;
  const [p]=await tx`insert into adminpoint.projects(organization_id,name) values(${org.id},${project}) returning id`;
  const [role]=await tx`insert into adminpoint.roles(organization_id,project_id,name) values(${org.id},${p.id},'Administrator projekta') returning id`;
  await tx`insert into adminpoint.role_permissions(organization_id,project_id,role_id,permission) select ${org.id},${p.id},${role.id},code from adminpoint.permissions`;
  await tx`insert into adminpoint.memberships(organization_id,project_id,user_id,role_id) values(${org.id},${p.id},${user},${role.id})`;
  console.log(JSON.stringify({organizationId:org.id,projectId:p.id}));
 });
} catch {console.error('Stvaranje projekta nije uspjelo; transakcija je poništena.');process.exitCode=1;}
finally {await sql.end();}
}
main().catch(()=>{ console.error("Neispravni argumenti ili konfiguracija."); process.exitCode=1; });
