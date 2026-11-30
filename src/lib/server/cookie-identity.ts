import 'server-only';
import {cookies} from 'next/headers';
import {authenticatedUser} from './tenant';
import {SESSION_COOKIE} from './login-security';
export async function cookieIdentity(){
 const token=(await cookies()).get(SESSION_COOKIE)?.value;
 if(!token)return null;
 const id=await authenticatedUser(new Request('https://session.internal',{headers:{authorization:'Bearer '+token}}));
 return id?{id,token}:null;
}
