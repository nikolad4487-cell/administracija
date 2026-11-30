'use client';
import {useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
export default function Session(){const router=useRouter(),[error,setError]=useState('');
 async function renew(){setError('');try{const r=await fetch('/api/auth/refresh',{method:'POST'});if(r.ok){router.replace('/workspace');router.refresh();}else if(r.status===401){router.replace('/login');}else setError('Obnova nije dostupna. Pokušajte ponovno.');}catch{setError('Veza nije uspjela.');}}
 useEffect(()=>{void renew();},[]);
 return <main className="login-shell"><section className="login-card"><h1>AdmiNova</h1><p role="status">{error||'Obnavljamo sigurnu sesiju…'}</p>{error&&<button className="button" onClick={renew}>Pokušaj ponovno</button>}</section></main>;
}
