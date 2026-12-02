import {fullContext,bridgeUser,bridgeJson,bridgeFailure} from '@/lib/server/integrations/formapoint-bridge';
export const dynamic='force-dynamic';
export async function GET(request:Request,context:{params:Promise<{projectId:string}>}){try{const ctx=await fullContext(request,(await context.params).projectId);return bridgeJson({user:await bridgeUser(ctx.sourceToken),expiresAt:ctx.registry.expires_at});}catch(error){return bridgeFailure(error);}}
