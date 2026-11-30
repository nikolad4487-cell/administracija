'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
export default function PasswordForm(){
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),router=useRouter();
 return <section className="work-panel"><h2>Promjena lozinke</h2><p>Nakon promjene bit će potrebna ponovna prijava na svim uređajima.</p><form className="profile-form" onSubmit={async e=>{
  e.preventDefault();const form=e.currentTarget,fields=new FormData(form);
  if(fields.get('password')!==fields.get('confirm')){setError('Nove lozinke nisu jednake.');return;}
  setBusy(true);setError('');try{
   const r=await fetch('/api/auth/password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({current_password:fields.get('current_password'),password:fields.get('password')})});
   const data=await r.json();if(r.ok){form.reset();router.replace('/login');}else setError(data.error||'Promjena nije uspjela.');
  }catch{setError('Veza nije uspjela.');}finally{setBusy(false);}
 }}><label htmlFor="current-password">Trenutačna lozinka</label><input id="current-password" type="password" name="current_password" autoComplete="current-password" required maxLength={1024}/><label htmlFor="new-password">Nova lozinka (najmanje 12 znakova)</label><input id="new-password" type="password" name="password" autoComplete="new-password" required minLength={12} maxLength={128}/><label htmlFor="confirm-password">Ponovite novu lozinku</label><input id="confirm-password" type="password" name="confirm" autoComplete="new-password" required minLength={12} maxLength={128}/>{error&&<p role="alert">{error}</p>}<button className="button" disabled={busy}>{busy?'Spremanje…':'Promijeni lozinku'}</button></form></section>;
}
