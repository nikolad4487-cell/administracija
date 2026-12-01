import Link from 'next/link';
import ForgotForm from './form';
export const dynamic='force-dynamic';
export default function Forgot(){
 if(process.env.AUTH_RECOVERY_ENABLED==='true')return <ForgotForm/>;
 return <main className="login-shell"><section className="login-card"><p className="eyebrow">ADMINOVA</p><h1 style={{fontSize:32,letterSpacing:-1}}>Oporavak lozinke</h1><p>Slanje poveznice za oporavak još nije omogućeno. Obratite se administratoru računa.</p><Link href="/login">Natrag na prijavu</Link></section></main>;
}
