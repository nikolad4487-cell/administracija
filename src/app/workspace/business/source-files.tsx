'use client';

import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { uploadPortfolio } from './portfolio-upload';
import { portfolioReadiness, PORTFOLIO_ACTIVATION_MESSAGE, type PortfolioReadiness } from './portfolio-readiness';
import { PORTFOLIO_MAX_SIZE } from '@/lib/business/portfolio-transfer';
import { uploadSourceFile } from './source-upload';
import { RelationInput } from './resource-panel';

type PortfolioDraft = { key: string; title: string; description: string; file: File | null; id?: string };
const newDraft = (): PortfolioDraft => ({ key: crypto.randomUUID(), title: '', description: '', file: null });

export async function sourceDownload(project: string, id: string, portfolio = false) {
  const path = portfolio ? '/functions/v1/portfolio-download' : '/functions/v1/download';
  const response = await fetch(`/api/v1/projects/${project}/formapoint/bridge?` + new URLSearchParams({ target: 'supabase', path }), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(portfolio ? { id } : { file_id: id }),
  });
  const body = await response.json();
  if (!response.ok) throw Error('Preuzimanje nije potvrđeno. Provjerite sigurnosni status datoteke.');
  const url = new URL(body.url);
  if (url.protocol !== 'https:' || url.host !== 'heseilggogbtmqeuwlku.supabase.co' || !url.pathname.startsWith('/storage/v1/object/sign/') || url.username || url.password) throw Error('Izvor nije vratio dopuštenu poveznicu.');
  return url.toString();
}

export default function SourceFiles({ projectId, portfolio, onDone }: { projectId: string; portfolio?: boolean; onDone: () => void }) {
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const [progress, setProgress] = useState(0);
  const [availability, setAvailability] = useState<PortfolioReadiness | null>(null);
  const [checking, setChecking] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');
  const [check, setCheck] = useState(0);
  const [order, setOrder] = useState('');
  const [drafts, setDrafts] = useState<PortfolioDraft[]>([newDraft()]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!portfolio) return;
    const abort = new AbortController();
    setChecking(true); setAvailability(null); setAvailabilityError('');
    portfolioReadiness(projectId, abort.signal).then(setAvailability).catch((cause) => {
      if (!abort.signal.aborted) setAvailabilityError(cause instanceof Error ? cause.message : 'Provjera nije uspjela.');
    }).finally(() => { if (!abort.signal.aborted) setChecking(false); });
    return () => abort.abort();
  }, [projectId, portfolio, check]);

  const pending = drafts.filter((draft) => !draft.id);
  const uploaded = drafts.filter((draft) => draft.id);
  const updateDraft = (key: string, patch: Partial<PortfolioDraft>) => setDrafts((rows) => rows.map((row) => row.key === key ? { ...row, ...patch } : row));

  async function uploadBatch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const rows = drafts.filter((draft) => !draft.id);
    if (!rows.length) return;
    setBusy(true); setError(''); setNotice(''); setProgress(0);
    const total = rows.reduce((sum, row) => sum + (row.file?.size || 0), 0);
    let completed = 0;
    controller.current = new AbortController();
    try {
      for (const row of rows) {
        if (!(row.file instanceof File) || row.file.size < 1 || row.file.size > PORTFOLIO_MAX_SIZE) throw Error(`Datoteka „${row.title || row.file?.name || ''}” mora imati do 50 MB.`);
        const result = await uploadPortfolio(projectId, row.file, row.title, row.description, (sent) => {
          setProgress(total ? Math.min(100, Math.floor(((completed + sent) / total) * 100)) : 0);
        }, controller.current.signal);
        if (typeof result?.id !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(result.id)) throw Error('Izvor nije potvrdio identifikator prenesene Portfolio datoteke.');
        completed += row.file.size;
        updateDraft(row.key, { id: result.id });
        setProgress(total ? Math.min(100, Math.floor((completed / total) * 100)) : 100);
      }
      setNotice(`Preneseno ${rows.length} ${rows.length === 1 ? 'datoteka' : 'datoteka'}. Pregledajte ih, pa ih objavite jednom završnom potvrdom.`);
      onDone();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Prijenos nije potvrđen. Uspješno prenesene datoteke ostaju spremne za zajedničku objavu.');
      onDone();
    } finally { controller.current = null; setBusy(false); }
  }

  async function publishBatch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!confirmed || reason.trim().length < 10 || !uploaded.length) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch(`/api/v1/projects/${projectId}/business`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'workflow', operation: 'publish_portfolio_batch', resource: 'portfolio', confirmed: true, requestId: crypto.randomUUID(), data: { p_ids: uploaded.map((row) => row.id), p_reason: reason.trim() } }),
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || 'Zajednička objava nije potvrđena.');
      const count = uploaded.length;
      setDrafts([newDraft()]); setConfirmed(false); setReason('');
      setNotice(`Objavljeno ${count} ${count === 1 ? 'Portfolio stavka' : 'Portfolio stavki'} na FormaPointu.`);
      onDone();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Zajednička objava nije potvrđena.'); }
    finally { setBusy(false); }
  }

  return <section className="work-panel">
    <h2>{portfolio ? 'Nove Portfolio datoteke' : 'Prenesi datoteku narudžbe'}</h2>
    <p>{portfolio ? 'Dodajte više radova, prenesite ih zajedno i objavite kao zasebne stavke jednom završnom potvrdom. Svaka datoteka ostaje privatna do pregleda.' : 'Datoteka ostaje u izvornom privatnom spremištu i prolazi postojeću sigurnosnu provjeru.'}</p>
    {portfolio && checking && <p role="status">Provjera dostupnosti prijenosa…</p>}
    {portfolio && !checking && (availability?.ready === false || availabilityError) && <div className="work-message" role="status"><p>{availabilityError || PORTFOLIO_ACTIVATION_MESSAGE}</p><button type="button" className="button secondary-button" onClick={() => setCheck((value) => value + 1)}>Ponovno provjeri prijenos</button></div>}
    {error && <p role="alert" className="work-message">{error}</p>}
    {notice && <p role="status" className="work-message">{notice}</p>}

    {portfolio ? <>
      <form className="business-form" onSubmit={uploadBatch}>
        {drafts.map((draft, index) => <fieldset className="wide" key={draft.key} disabled={busy || !!draft.id}>
          <legend>{draft.id ? `Prenesena datoteka ${index + 1} · čeka objavu` : `Portfolio datoteka ${index + 1}`}</legend>
          {draft.id ? <p>{draft.title} — {draft.file?.name}</p> : <>
            <label>Naslov<input required minLength={3} maxLength={150} value={draft.title} onChange={(event) => updateDraft(draft.key, { title: event.target.value })}/></label>
            <label>Opis<textarea required minLength={10} maxLength={10000} value={draft.description} onChange={(event) => updateDraft(draft.key, { description: event.target.value })}/></label>
            <label>Datoteka (do 50 MB)<input type="file" required onChange={(event) => updateDraft(draft.key, { file: event.target.files?.[0] || null })}/></label>
            {!draft.id && drafts.length > 1 && <button type="button" className="button secondary-button" onClick={() => setDrafts((items) => items.filter((item) => item.key !== draft.key))}><Trash2 size={16}/> Ukloni datoteku</button>}
          </>}
        </fieldset>)}
        <div className="wide project-actions">
          <button type="button" className="button secondary-button" disabled={busy || drafts.length >= 50} onClick={() => setDrafts((items) => [...items, newDraft()])}><Plus size={16}/> Dodaj još jednu</button>
          {busy && <><label>Napredak prijenosa<progress max={100} value={progress}/><span role="status">{progress} %</span></label><button type="button" className="button secondary-button" onClick={() => controller.current?.abort()}>Otkaži prijenos</button></>}
          {pending.length > 0 && <button className="button" disabled={busy || checking || !!availabilityError || !availability?.ready}>{busy ? 'Prijenos…' : `Prenesi ${pending.length} ${pending.length === 1 ? 'datoteku' : 'datoteka'}`}</button>}
        </div>
      </form>

      {uploaded.length > 0 && <form className="business-form" onSubmit={publishBatch}>
        <h3 className="wide">Zajednička provjera i objava · {uploaded.length} datoteka</h3>
        <p className="wide">Prije objave otvorite i provjerite svaku prenesenu datoteku odgovarajućim sigurnosnim alatom. Ova radnja ne pokreće antivirus. Objavljene stavke postaju vidljive na javnoj stranici FormaPointa /portfolio.</p>
        <label className="wide">Alat i obrazloženje provjere<textarea required minLength={10} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Navedite korišteni alat i potvrdu da su datoteke pregledane te da imate prava objave."/></label>
        <label className="wide"><input type="checkbox" required checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)}/> Potvrđujem da sam pregledao/la sve odabrane datoteke, riješio/la prava objave i dopuštam njihovu javnu objavu.</label>
        <div className="wide"><button className="button" disabled={busy || !confirmed || reason.trim().length < 10}>{busy ? 'Objavljivanje…' : `Objavi svih ${uploaded.length} datoteka`}</button></div>
      </form>}
    </> : <form className="business-form" onSubmit={async (event) => {
      event.preventDefault(); const form = event.currentTarget, fields = new FormData(form), file = fields.get('file'); setBusy(true); setError(''); setNotice('');
      try {
        if (!(file instanceof File) || file.size < 1 || file.size > 20 * 1024 * 1024) throw Error('Odaberite datoteku do 20 MiB.');
        fields.set('order_id', order); const response = await uploadSourceFile(projectId, '/functions/v1/upload', fields), body = await response.json();
        if (!response.ok) throw Error(body.error || 'Izvor nije prihvatio datoteku.');
        form.reset(); setNotice('Datoteka je zaprimljena i čeka sigurnosnu provjeru.'); onDone();
      } catch (cause) { setError(cause instanceof Error ? cause.message : 'Prijenos nije potvrđen.'); }
      finally { setBusy(false); }
    }}>
      <label>Narudžba<RelationInput field={{ key: 'order_id', label: 'Narudžba', kind: 'reference', reference: 'orders', required: true }} value={order} onChange={setOrder} endpoint={`/api/v1/projects/${projectId}/business`}/></label>
      <label>Vrsta<select name="kind"><option value="attachment">Privitak</option><option value="preview">Pregled rada (PNG/JPEG)</option><option value="final">Završni rad</option></select></label>
      <label>Datoteka<input name="file" type="file" required accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"/></label>
      <div className="wide"><button className="button" disabled={busy}>{busy ? 'Prijenos…' : 'Prenesi datoteku'}</button></div>
    </form>}
  </section>;
}
