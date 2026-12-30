import { ArrowRight, Blocks, FolderKanban, LockKeyhole, Puzzle } from "lucide-react";

const features = [
  { icon: FolderKanban, title: "Organizacije i projekti", text: "Pristupite projektima i poslovnim evidencijama dostupnima vašoj organizaciji." },
  { icon: Puzzle, title: "Moduli prema potrebama", text: "U radnom prostoru otvorite aktivirane module i dokumente za odabrani projekt." },
  { icon: LockKeyhole, title: "Pristup prema ovlastima", text: "Sadržaj i radnje ovise o vašem članstvu, ulozi i uključenim modulima." },
];

export default function Home() {
  return <div className="shell">
    <aside>
      <a className="brand" href="/" aria-label="AdmiNova početna"><Blocks size={28}/><span>AdmiNova</span></a>
      <div className="workspace">ADMINOVA<br/><strong>Poslovni prostor</strong></div>
      <nav aria-label="Glavna navigacija"><a className="selected" href="/" aria-current="page">Početna</a><a href="/login">Prijava</a><a href="/workspace">Radni prostor <ArrowRight size={16}/></a></nav>
      <p className="aside-note">Dostupnost projekata i modula ovisi o vašim ovlastima.</p>
    </aside>
    <main id="main-content">
      <header><span>AdmiNova / Početna</span><a href="/login">Prijava</a></header>
      <section className="hero" aria-labelledby="home-title">
        <p className="eyebrow">VAŠ POSLOVNI PROSTOR</p>
        <h1 id="home-title">Poslovanje na <em>jednom mjestu.</em></h1>
        <p className="intro">Organizacije, projekti i dostupni poslovni moduli u zajedničkom radnom prostoru. Prijavite se kako biste nastavili s radom.</p>
        <div className="home-actions"><a className="button" href="/login">Prijavite se <ArrowRight size={18}/></a><a className="home-secondary" href="/workspace">Otvori radni prostor <ArrowRight size={18}/></a></div>
      </section>
      <section aria-labelledby="features-title"><div className="section-title"><h2 id="features-title">Prostor prilagođen vašem radu</h2></div><div className="cards">{features.map(({icon: Icon,title,text})=><article key={title}><Icon size={25} aria-hidden="true"/><h3>{title}</h3><p>{text}</p></article>)}</div></section>
      <section className="notice"><span className="dot"/><div><h2>Vaš projekt, vaše ovlasti</h2><p>Nakon prijave odaberite projekt. Prikazani sadržaj ovisi o aktiviranim modulima i dodijeljenim ovlastima.</p></div></section>
      <footer>AdmiNova <span>Organizacije · Projekti · Poslovni moduli</span></footer>
    </main>
  </div>;
}
