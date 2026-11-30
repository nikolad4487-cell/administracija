export function sameOrigin(request:Request) {
 const origin=request.headers.get('origin');
 if(origin===null)return false;
 const target=new URL(request.url);
 // Next's internal URL can use localhost behind the deployment adapter.
 // Host is the HTTP request authority; never substitute X-Forwarded-Host.
 const authority=request.headers.get('host');
 if(authority){if(/[\s/@\\?#]/.test(authority))return false;target.host=authority;}
 return origin===target.origin;
}
export const SESSION_COOKIE=process.env.NODE_ENV==='production'?'__Host-ap360-session':'ap360-session';

export const REFRESH_COOKIE=process.env.NODE_ENV==='production'?'__Host-ap360-refresh':'ap360-refresh';
