import type {NavigationModule} from '@/lib/business/navigation';
export type Project={id:string;organization_id:string;name:string;currency:string;language:string;timezone:string;description:string;mode:string};
export type WorkspaceData={projectOpened:boolean;initialTab:string;canReadDocuments:boolean;canReadFormapoint:boolean;canManageProject:boolean;projects:Project[];selected?:Project;profile:{id:string;display_name:string;administrativeRole?:string|null};organizations:{id:string;name:string}[];modules:NavigationModule[];events:{id:string;kind:string;created_at:string}[]};
