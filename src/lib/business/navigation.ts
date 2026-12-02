import {moduleResources,nativeModuleCodes,type Resource} from './catalog';
import {formapointResource} from './formapoint-contracts';
export type NavigationModule={code:string;name:string;readable?:boolean;writable?:boolean;provider?:string|null};
export const navigationGroups=[
 {id:'overview',name:'Pregled',views:['dashboard','project','overview','analytics','notifications']},
 {id:'users',name:'Korisnici',views:['access','clients','employee_portal']},
 {id:'sales',name:'Prodaja',views:['catalog','orders','promotions']},
 {id:'finance',name:'Financije',views:['finance','invoices','accounting','payments']},
 {id:'operations',name:'Operativa',views:['documents','registry','contracts','procurement','inventory','manufacturing','assets']},
 {id:'team',name:'Tim i projekti',views:['hr','projects','tasks','calendar','communications','email']},
 {id:'content',name:'Sadržaj',views:['content','newsletter','seo','branding']},
 {id:'support',name:'Podrška',views:['support','knowledge','customer_portal']},
 {id:'settings',name:'Postavke',views:['settings','modules','connections','automation','custom_fields','audit','profile']},
] as const;
export function groupForView(view:string){return navigationGroups.find(group=>(group.views as readonly string[]).includes(view))||navigationGroups[0];}
export function navigationModules(modules:NavigationModule[]){return modules.filter(module=>module.readable!==false&&nativeModuleCodes.includes(module.code));}
export function navigationResources(module:NavigationModule):Resource[]{return moduleResources(module.code).filter(resource=>!(resource.code==='source_users'&&module.provider!=='formapoint')).map(resource=>resource.source&&module.provider==='formapoint'?formapointResource(resource):{...resource,create:resource.localCreate??resource.create});}
export function workspaceHref(project:string|undefined,view:string,extra:Record<string,string>={}){
 if(view==='overview')return '/workspace';
 const query=new URLSearchParams({...project?{project}:{},...view==='project'?{}:{view},...extra});return '/workspace?'+query;
}
export const createLabels:Record<string,string>={contacts:'Novi kontakt',services:'Nova usluga',categories:'Nova kategorija',employees:'Novi zaposlenik',tasks:'Novi zadatak',events:'Novi događaj',business_projects:'Novi poslovni projekt',contracts:'Novi ugovor',invoices:'Novi dokument',tickets:'Novi zahtjev',project_contacts:'Novi kontakt u adresaru'};
