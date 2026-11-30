'use client';
export default function Error({reset}:{reset:()=>void}){return <main className="login-shell"><section className="login-card"><h1>Radni prostor trenutačno nije dostupan</h1><p>Pokušajte ponovno. Ako se problem nastavi, obratite se administratoru.</p><button className="button" onClick={reset}>Pokušaj ponovno</button></section></main>;}
