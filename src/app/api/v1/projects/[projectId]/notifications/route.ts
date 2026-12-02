import {boundedJson} from '@/lib/server/request-json';
import {businessJson,businessFailure} from '@/lib/server/business/records';
import {listNotifications,markNotification} from '@/lib/server/business/notifications';
export const dynamic='force-dynamic';
type Context={params:Promise<{projectId:string}>};
export async function GET(request:Request,context:Context){try{return businessJson(await listNotifications(request,(await context.params).projectId));}catch(e){return businessFailure(e);}}
export async function POST(request:Request,context:Context){try{return businessJson(await markNotification(request,(await context.params).projectId,await boundedJson(request,4096)));}catch(e){return businessFailure(e);}}
