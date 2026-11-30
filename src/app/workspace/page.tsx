import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {SESSION_COOKIE} from '@/lib/server/login-security';
import {authenticatedUser} from '@/lib/server/tenant';
export const dynamic='force-dynamic';
export default async function Workspace() {
 const token=(await cookies()).get(SESSION_COOKIE)?.value;
 if(!token)redirect('/login');
 let user:string|null=null;
 try{user=await authenticatedUser(new Request('https://session.internal',{headers:{authorization:'Bearer '+token}}));}catch{}
 if(!user)redirect('/login');
 return <main className="login-shell"><section className="login-card"><p className="eyebrow">ADMINPOINT 360</p><h1>Prijava je<br/><em>uspješna.</em></h1><p className="intro">Vaš korisnički račun je potvrđen. Prikaz organizacija i poslovnih modula još je u razvoju. Prijava sama ne dodjeljuje dodatne ovlasti.</p><form method="post" action="/api/auth/logout"><button className="button" type="submit">Odjavi se</button></form></section></main>;
}
