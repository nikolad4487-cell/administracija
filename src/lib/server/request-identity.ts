import 'server-only';
import {authenticatedUser} from './tenant';
import {cookieIdentity} from './cookie-identity';
import {sameOrigin} from './login-security';
import {InputError} from './request-json';
// Explicit bearer always wins, including invalid bearer. Cookies never rescue it.
export async function requestIdentity(request:Request,mutation=false){
 const authorization=request.headers.get('authorization');
 if(authorization!==null){const id=await authenticatedUser(request);return id?{id,authorization}:null;}
 if(mutation&&!sameOrigin(request))throw new InputError('Zahtjev nije dopušten.',403);
 const current=await cookieIdentity();return current?{id:current.id,authorization:'Bearer '+current.token}:null;
}
