import 'server-only';
import {NextResponse} from 'next/server';
import {z} from 'zod';
import {SESSION_COOKIE,REFRESH_COOKIE,MFA_COOKIE,PKCE_COOKIE,RECOVERY_COOKIE,MFA_FLOW_COOKIE} from './login-security';
export const sessionSchema=z.object({access_token:z.string().min(1),refresh_token:z.string().min(1),expires_in:z.number().positive(),user:z.object({id:z.string().uuid()})});
const settings={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/'};
export function setSession(response:NextResponse,session:z.infer<typeof sessionSchema>) {
 clearPendingMfa(response);
 for(const name of [RECOVERY_COOKIE,PKCE_COOKIE])response.cookies.set(name,'',{...settings,maxAge:0});
 response.cookies.set(SESSION_COOKIE,session.access_token,{...settings,maxAge:Math.floor(Math.min(session.expires_in,3600))});
 response.cookies.set(REFRESH_COOKIE,session.refresh_token,{...settings,maxAge:60*60*24*7});
 response.headers.set('Cache-Control','no-store');return response;
}
export function clearSession(response:NextResponse){for(const name of [SESSION_COOKIE,REFRESH_COOKIE,MFA_COOKIE,PKCE_COOKIE,RECOVERY_COOKIE,MFA_FLOW_COOKIE])response.cookies.set(name,'',{...settings,maxAge:0});response.headers.set('Cache-Control','no-store');return response;}
export function pendingMfa(response:NextResponse,token:string){
 clearSession(response);response.cookies.set(MFA_COOKIE,token,{...settings,maxAge:300});return response;
}
export function clearPendingMfa(response:NextResponse){for(const name of [MFA_COOKIE,MFA_FLOW_COOKIE])response.cookies.set(name,'',{...settings,maxAge:0});return response;}
export function recoverySession(response:NextResponse,token:string){clearSession(response);response.cookies.set(RECOVERY_COOKIE,token,{...settings,maxAge:600});return response;}
export function recoveryVerifier(response:NextResponse,verifier:string){response.cookies.set(PKCE_COOKIE,verifier,{...settings,maxAge:3600});response.headers.set('Cache-Control','no-store');return response;}
export function recoveryMfa(response:NextResponse,token:string){pendingMfa(response,token);response.cookies.set(MFA_FLOW_COOKIE,'recovery',{...settings,maxAge:300});return response;}
