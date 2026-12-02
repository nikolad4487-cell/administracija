import type {Session} from '@supabase/supabase-js';
const params=new URLSearchParams(location.search);
export const project=params.get('project')||'';
if(!/^[a-f0-9-]{36}$/i.test(project))throw Error('Otvorite FormaPoint kroz projekt u AdmiNovi.');
export const bridgeRoot='/api/v1/projects/'+project+'/formapoint/bridge';
const nativeFetch=window.fetch.bind(window);
let current:Session|null=null;
const listeners=new Set<(event:string,session:Session|null)=>void>();
function tellParent(type:string){window.parent.postMessage({type,project},location.origin);}
export function bridgeSession(){return current;}
export function bridgeSubscribe(callback:(event:string,session:Session|null)=>void){listeners.add(callback);queueMicrotask(()=>callback('INITIAL_SESSION',current));return {data:{subscription:{unsubscribe:()=>listeners.delete(callback)}}};}
export async function initializeBridge(){
 const r=await nativeFetch(bridgeRoot+'/session',{credentials:'same-origin',cache:'no-store'});const data=await r.json();
 if(!r.ok){tellParent('formapoint-session-required');throw Error(data.error||'Ponovno povežite FormaPoint u AdmiNovi.');}
 current={access_token:'adminova-server-session',refresh_token:'adminova-server-session',token_type:'bearer',expires_in:Math.max(1,Math.floor((new Date(data.expiresAt).getTime()-Date.now())/1000)),expires_at:Math.floor(new Date(data.expiresAt).getTime()/1000),user:data.user};
 window.fetch=bridgeFetch;
}
export async function bridgeSignIn(email:string,password:string){
 const r=await nativeFetch('/api/v1/projects/'+project+'/formapoint',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'connect',email,password})});const data=await r.json();if(!r.ok)return {data:{user:null,session:null},error:new Error(data.error)};
 await initializeBridge();for(const callback of listeners)callback('SIGNED_IN',current);return {data:{user:current!.user,session:current},error:null};
}
export async function bridgeSignOut(){
 const r=await nativeFetch('/api/v1/projects/'+project+'/formapoint',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'disconnect'})});if(!r.ok)return {error:new Error('Odjava nije potvrđena.')};current=null;for(const callback of listeners)callback('SIGNED_OUT',null);tellParent('formapoint-session-required');return {error:null};
}
export async function bridgeFetch(input:RequestInfo|URL,init?:RequestInit):Promise<Response>{
 const request=new Request(input,init),url=new URL(request.url,location.origin);
 let target:string|null=null,path=url.pathname+url.search;
 if(url.origin==='https://heseilggogbtmqeuwlku.supabase.co'){
  // Signed asset capabilities contain no source session JWT and can download directly.
  if(url.pathname.startsWith('/storage/v1/object/sign/')&&url.searchParams.has('token'))return nativeFetch(request);
  target='supabase';
 }else if(url.origin===location.origin&&['/api/seo','/api/webmail-sync','/api/indexnow'].includes(url.pathname))target='site';
 if(!target)return nativeFetch(request);
 const headers=new Headers(request.headers);headers.delete('authorization');headers.delete('apikey');
 const body=['GET','HEAD'].includes(request.method)?undefined:await request.arrayBuffer();
 if(body&&body.byteLength>3*1024*1024){
  const start=await nativeFetch(bridgeRoot+'/uploads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({target,path,method:request.method,contentType:headers.get('content-type'),length:body.byteLength})});
  const created=await start.json();if(!start.ok)return new Response(JSON.stringify(created),{status:start.status,headers:{'Content-Type':'application/json'}});
  try{for(let part=0;part*3*1024*1024<body.byteLength;part++){const r=await nativeFetch(bridgeRoot+'/uploads/'+created.id+'?part='+part,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:body.slice(part*3*1024*1024,(part+1)*3*1024*1024)});if(!r.ok)return r;}
   return await nativeFetch(bridgeRoot+'/uploads/'+created.id,{method:'POST',headers:{'Content-Type':'application/json'},body:'{"complete":true}'});
  }finally{await nativeFetch(bridgeRoot+'/uploads/'+created.id,{method:'DELETE'}).catch(()=>{});}
 }
 const r=await nativeFetch(bridgeRoot+'?'+new URLSearchParams({target,path}),{method:request.method,headers,body,credentials:'same-origin',redirect:'follow',signal:request.signal});
 if(r.status===401)tellParent('formapoint-session-required');return r;
}
export async function bridgeUpdateUser(attributes:Record<string,unknown>){
 const r=await bridgeFetch('https://heseilggogbtmqeuwlku.supabase.co/auth/v1/user',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(attributes)});const data=await r.json();if(!r.ok)return {data:{user:null},error:new Error(data.error||'Promjena nije uspjela.')};if(current)current={...current,user:data};for(const callback of listeners)callback('USER_UPDATED',current);return {data:{user:data},error:null};
}
export function openBridgeExternal(url:string){window.parent.postMessage({type:'formapoint-open-external',project,url},location.origin);}
