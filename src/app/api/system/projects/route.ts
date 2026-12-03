import {systemProjects} from '@/lib/server/system-projects';
export const dynamic='force-dynamic';
export const GET=(request:Request)=>systemProjects(request);
export const POST=(request:Request)=>systemProjects(request,true);
