import 'server-only';
export const BUCKET='adminpoint-documents';
export async function storageRequest(path: string, token: string, init: RequestInit) {
 const base=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!base||!key)throw new Error('storage_not_configured');
 const url=new URL('/storage/v1/'+path,base);if(url.protocol!=='https:')throw new Error('invalid_storage_endpoint');
 const headers=new Headers(init.headers);headers.set('authorization',token);headers.set('apikey',key);
 return fetch(url,{...init,headers,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
}
export function objectPath(doc: {organization_id:string;project_id:string;storage_key:string}) {
 return `${doc.organization_id}/${doc.project_id}/${doc.storage_key}`;
}
