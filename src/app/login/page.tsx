import Link from 'next/link';
import {headers} from 'next/headers';
import {database} from '@/lib/server/database';
import {publicLoginBranding,requestScope} from '@/lib/server/project-scope';
import {defaultLoginBranding,loginBranding} from '@/lib/server/login-branding';
import type {CSSProperties} from 'react';
import {Blocks,ShieldCheck} from 'lucide-react';
import LoginForm from './form';
export default async function Login() {
 let branding=defaultLoginBranding;
 try {
  const h=await headers(),authority=h.get('host')||'';
  const scope=requestScope(new Request(`https://${authority}`,{headers:{host:authority}}));
  if(!scope.central){
   const sql=database();
   if(sql){const project=await sql.begin(tx=>publicLoginBranding(tx,scope.hostname));if(project)branding=loginBranding(project.login_branding,project.name);}
  }
 }catch{/* Unknown/unavailable branding never reveals internal errors or business data. */}

 return <main className="login-shell" style={{"--accent":branding.accent} as CSSProperties}><section className="login-intro"><Link href="/" className="brand"><Blocks size={30}/>{branding.title}</Link><p className="eyebrow">VAŠ POSLOVNI PROSTOR</p><h1>Dobro došli<br/><em>natrag.</em></h1><p className="intro">Siguran pristup vašem računu. Organizacije i projekti dostupni su prema dodijeljenim ovlastima.</p><div className="login-security"><ShieldCheck size={22}/><span>Neovisna prijava za AdmiNova</span></div></section><section className="login-card"><p className="eyebrow">PRIJAVA U SUSTAV</p><h2>Prijavite se</h2><p className="login-description">{branding.subtitle}</p><LoginForm/><p><Link className="login-back" href="/forgot-password">Zaboravili ste lozinku?</Link></p><p className="login-help">Za oporavak računa upotrijebite sigurnu poveznicu poslanu na vašu e-mail adresu.</p><Link href="/" className="login-back">← Natrag na početnu stranicu</Link></section></main>;
}
