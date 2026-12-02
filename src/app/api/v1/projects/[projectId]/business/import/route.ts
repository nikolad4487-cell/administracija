import {boundedJson} from '@/lib/server/request-json';
import {businessJson,businessFailure} from '@/lib/server/business/records';
import {importContacts} from '@/lib/server/business/contact-import';
export const dynamic='force-dynamic';export const maxDuration=300;
export async function POST(request:Request,context:{params:Promise<{projectId:string}>}){try{return businessJson(await importContacts(request,(await context.params).projectId,await boundedJson(request,1024*1024)));}catch(e){return businessFailure(e);}}
