'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
export default function LoginForm() {
 const [busy,setBusy]=useState(false),[error,setError]=useState('');const router=useRouter();
 return <form onSubmit={async event=>{
  event.preventDefault();setBusy(true);setError('');const fields=new FormData(event.currentTarget);
  try {
   const response=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:String(fields.get('email')||'').trim(),password:fields.get('password')})});
   const data=await response.json();if(!response.ok){setError(data.error||'Prijava nije uspjela.');return;}
   if(data.mfaRequired){router.replace('/mfa');return;}
   router.replace('/workspace');router.refresh();
  }catch{setError('Veza nije uspjela. Pokušajte ponovno.');}finally{setBusy(false);}
 }}>
 <label htmlFor="email">E-mail adresa</label><input id="email" name="email" type="email" autoComplete="username" placeholder="ime@tvrtka.hr" required maxLength={254} disabled={busy}/>
 <label htmlFor="password">Lozinka</label><input id="password" name="password" type="password" autoComplete="current-password" required maxLength={1024} disabled={busy}/>
 {error&&<p className="login-error" role="alert">{error}</p>}
 <button className="button" type="submit" disabled={busy}>{busy?'Prijava u tijeku…':'Prijavi se'}</button>
 </form>;
}
