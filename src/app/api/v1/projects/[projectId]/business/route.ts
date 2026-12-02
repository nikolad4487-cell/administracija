import {runWorkflow} from '@/lib/server/business/workflows';
import {boundedJson} from '@/lib/server/request-json';
import {businessJson,businessFailure,listRecords,mutateRecord} from '@/lib/server/business/records';
export const dynamic='force-dynamic';export const maxDuration=300;
type Context={params:Promise<{projectId:string}>};
export async function GET(request:Request,ctx:Context){try{return businessJson(await listRecords(request,(await ctx.params).projectId,new URL(request.url).searchParams.get('resource')||''));}catch(error){return businessFailure(error);}}
export async function POST(request:Request,ctx:Context){try{const body=await boundedJson(request,1024*1024);return businessJson(body&&typeof body==='object'&&'action'in body&&body.action==='workflow'?await runWorkflow(request,(await ctx.params).projectId,body):await mutateRecord(request,(await ctx.params).projectId,body));}catch(error){return businessFailure(error);}}
