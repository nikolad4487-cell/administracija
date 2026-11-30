import 'server-only';
export async function authRequest(path:string,init:RequestInit={}) {
 const base=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!base||!key)throw new Error('auth_not_configured');
 const url=new URL('/auth/v1/'+path,base);if(url.protocol!=='https:')throw new Error('auth_https_required');
 const headers=new Headers(init.headers);headers.set('apikey',key);
 return fetch(url,{...init,headers,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
}
