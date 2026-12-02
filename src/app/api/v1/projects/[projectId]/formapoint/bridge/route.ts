import {fullContext,executeBridge,bridgeFailure,readBridgeBody} from '@/lib/server/integrations/formapoint-bridge';
export const dynamic='force-dynamic';export const maxDuration=300;
async function handler(request:Request,context:{params:Promise<{projectId:string}>}){
 try{const ctx=await fullContext(request,(await context.params).projectId),query=new URL(request.url).searchParams;return await executeBridge(ctx,request,query.get('target')||'',query.get('path')||'',request.method,['GET','HEAD'].includes(request.method)?undefined:await readBridgeBody(request));}catch(error){return bridgeFailure(error);}
}
export {handler as GET,handler as HEAD,handler as POST,handler as PATCH,handler as PUT,handler as DELETE};
