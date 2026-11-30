import "server-only";
import postgres from "postgres";
import { z } from "zod";
import { database } from "./database";
const userSchema = z.object({ id: z.string().uuid() });
export async function authenticatedUser(request: Request) {
 const token = request.headers.get("authorization");
 if (!token?.match(/^Bearer [A-Za-z0-9._~-]+$/)) return null;
 const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if (!url || !key) return null;
 const endpoint = new URL('/auth/v1/user', url);
 if (endpoint.protocol !== 'https:') return null;
 const response = await fetch(endpoint, { headers: { authorization: token, apikey: key }, cache: 'no-store', signal: AbortSignal.timeout(5000), redirect: 'error' });
 if (!response.ok) return null;
 const result = userSchema.safeParse(await response.json());
 return result.success ? result.data.id : null;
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
