import Link from 'next/link';
import {Blocks,ShieldCheck} from 'lucide-react';
import LoginForm from './form';
export default function Login() {
 return <main className="login-shell"><section className="login-intro"><Link href="/" className="brand"><Blocks size={30}/>AdminPoint <b>360</b></Link><p className="eyebrow">VAŠ POSLOVNI PROSTOR</p><h1>Dobro došli<br/><em>natrag.</em></h1><p className="intro">Siguran pristup vašem računu. Organizacije i projekti dostupni su prema dodijeljenim ovlastima.</p><div className="login-security"><ShieldCheck size={22}/><span>Neovisna prijava za AdminPoint 360</span></div></section><section className="login-card"><p className="eyebrow">PRIJAVA U SUSTAV</p><h2>Prijavite se</h2><p className="login-description">Unesite podatke svojeg Supabase korisničkog računa za AdminPoint.</p><LoginForm/><p className="login-help">Ako ste zaboravili lozinku testnog računa, postavite novu u Supabase administraciji. Samostalni oporavak lozinke slijedi u nastavku razvoja.</p><Link href="/" className="login-back">← Natrag na početnu stranicu</Link></section></main>;
}
