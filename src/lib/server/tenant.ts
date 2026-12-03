import "server-only";
import postgres from "postgres";
import { z } from "zod";
import {sessionAllowed,tokenSessionId,mfaSatisfied} from "./session-policy";
import { database } from "./database";
import {administrationIdentityAllowed} from './administration-policy';
const userSchema = z.object({ id: z.string().uuid() });
export async function authenticatedUser(request: Request) {
 const token = request.headers.get("authorization");
 // Reject malformed JWTs before contacting Auth, including when its network is unavailable.
 // Shape alone never authenticates a token; Supabase still verifies every candidate below.
 if (!token?.match(/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/)) return null;
 const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if (!url || !key) return null;
 const endpoint = new URL('/auth/v1/user', url);
 if (endpoint.protocol !== 'https:') return null;
 const response = await fetch(endpoint, { headers: { authorization: token, apikey: key }, cache: 'no-store', signal: AbortSignal.timeout(5000), redirect: 'error' });
 if (!response.ok) return null;
 const provider=await response.json();
 if(!administrationIdentityAllowed(provider.email))return null;
 if(!mfaSatisfied(provider,token.slice(7)))return null;
 const result = userSchema.safeParse(provider);
 if(!result.success)return null;
 const profile=await withTenant(result.data.id,async tx=>{
  const [p]=await tx`select p.id,p.sessions_revoked_before from adminpoint.profiles p where p.id=${result.data.id} and not exists(select 1 from adminpoint.auth_sessions s where s.id=${tokenSessionId(token.slice(7))}::uuid and s.user_id=p.id and s.revoked_at is not null)`;return p;
 });
 return profile&&sessionAllowed(token.slice(7),profile.sessions_revoked_before)?result.data.id:null;
}
// Only pass an identity returned by the trusted authentication verifier, never a header/body user ID.
export async function withTenant<T>(userId: string, action: (tx: postgres.TransactionSql) => Promise<T>) {
 const id = z.string().uuid().parse(userId);
 const sql = database();
 if (!sql) throw new Error('database_not_configured');
 const result = await sql.begin(async tx => {
  try {await tx`set local role adminpoint_user`;}
  catch(error){
   if(typeof error==='object'&&error!==null&&'code' in error&&error.code==='42501')throw Object.assign(new Error('Runtime role switch denied'),{code:'RUNTIME_ROLE_DENIED'});
   throw error;
  }
  await tx`select set_config('adminpoint.user_id', ${id}, true)`;
  return await action(tx);
 });
 return result as T;
}
