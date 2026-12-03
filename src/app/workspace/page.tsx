import {databaseFailure} from '@/lib/server/health';
import {logError} from '@/lib/server/logger';
import {nativeModuleCodes} from '@/lib/business/catalog';
import {cookies,headers} from 'next/headers';
import {redirect,notFound,unstable_rethrow} from 'next/navigation';
import {REFRESH_COOKIE} from '@/lib/server/login-security';
import {cookieIdentity} from '@/lib/server/cookie-identity';
import {withTenant} from '@/lib/server/tenant';
import {scopedProjects,requestScope} from '@/lib/server/project-scope';
import Workspace from './workspace';
export const dynamic='force-dynamic';
async function loadWorkspace({searchParams}:{searchParams:Promise<{project?:string;view?:string}>}){
 const identity=await cookieIdentity();
 if(!identity){if((await cookies()).get(REFRESH_COOKIE))redirect('/session');redirect('/login');}
 const host=(await headers()).get('host')||'';
 const request=new Request('https://'+host,{headers:{host}});
 const {project:projectId,view}=await searchParams;
 if(view&&((!projectId&&view!=='profile')||!['modules','documents','formapoint','connections','notifications','profile',...nativeModuleCodes].includes(view)))notFound();
 const data=await withTenant(identity.id,async tx=>{
  const projects=await scopedProjects(tx,request);
  const selected=projectId?projects.find(p=>p.id===projectId):projects[0];
  if(projectId&&!selected)notFound();
  const [profile]=await tx`select id,display_name from adminpoint.profiles where id=${identity.id}`;
  const [roleSchema]=await tx`select to_regclass('adminpoint.administrators') is not null as ready`;
  const administrativeRoles=roleSchema.ready?await tx`select organization_id from adminpoint.administrators where user_id=${identity.id} and active`:[];
  const administrativeRole=administrativeRoles.some(r=>r.organization_id===null)?'Administrator sustava':administrativeRoles.some(r=>r.organization_id===selected?.organization_id)?'Administrator organizacije':null;
  const organizations=await tx`select id,name from adminpoint.organizations order by name`;
  const modules=selected?await tx`select m.code,m.name,b.provider,case when m.code=any(${nativeModuleCodes}) then adminpoint.business_allowed(${selected.organization_id},${selected.id},m.code) else true end as readable,case when m.code=any(${nativeModuleCodes}) then adminpoint.business_allowed(${selected.organization_id},${selected.id},m.code,true) else false end as writable from adminpoint.modules m join adminpoint.enabled_modules e on e.module_code=m.code left join adminpoint.business_providers b on b.project_id=e.project_id and b.module_code=m.code where e.project_id=${selected.id} and e.enabled order by m.name`:[];
  const [projectRights]=selected?await tx`select adminpoint.allowed(${selected.organization_id},${selected.id},'project.manage') as manage`:[];
  const [documentPermission]=selected?await tx`select adminpoint.allowed(${selected.organization_id},${selected.id},'documents.read') as readable`:[];
  const canReadDocuments=!!documentPermission?.readable&&modules.some(m=>m.code==='documents');
  if(view==='documents'&&!canReadDocuments)notFound();
  // New table/function is only needed for a project with an enabled adapter.
  const [fpPermission]=selected&&modules.some(m=>m.code==='formapoint')?await tx`select adminpoint.formapoint_allowed(${selected.id}) as allowed`:[];
  const canReadFormapoint=!!fpPermission?.allowed;
  if(['formapoint','connections'].includes(view||'')&&!canReadFormapoint)notFound();
  if(view&&nativeModuleCodes.includes(view)){const [gate]=selected?await tx`select adminpoint.business_allowed(${selected.organization_id},${selected.id},${view}) as readable`:[];if(!gate?.readable)notFound();}
  const events=await tx`select id,kind,created_at from adminpoint.auth_events where user_id=${identity.id} order by created_at desc limit 10`;
  return {projects,selected,projectOpened:!!projectId,initialTab:(view==='formapoint'?(modules.some(m=>m.code==='dashboard')?'dashboard':'connections'):view)||(projectId?'project':'overview'),canReadDocuments,canReadFormapoint,canManageProject:!!projectRights?.manage,canManageSystem:requestScope(request).central&&administrativeRoles.some(r=>r.organization_id===null),profile:{...profile,administrativeRole},organizations,modules,events};
 });
 return <Workspace data={JSON.parse(JSON.stringify(data))}/>;
}

export default async function Page(props:{searchParams:Promise<{project?:string;view?:string}>}){
 try{return await loadWorkspace(props);}catch(error){unstable_rethrow(error);logError('workspace_load_'+databaseFailure(error),crypto.randomUUID());throw new Error('Radni prostor trenutačno nije dostupan.');}
}
