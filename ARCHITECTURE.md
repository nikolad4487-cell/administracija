# Aktualna modularna arhitektura — radna verzija 2.12.2026.

Native radni prostor koristi `src/app/workspace/business`, ugovore/validaciju u `src/lib/business`, a `src/lib/server/business` provodi RLS upite i postupke. API `/api/v1/projects/:id/business` bira fiksni tipizirani lokalni ili source ugovor. FormaPoint ostaje odvojeni izvor svojih zapisa. Lokalni zapisi povezuju se s izvornim provjerenim identitetima, bez kopiranja njegovih poslovnih redaka. Nema iframea ni zasebnog Vite builda.

Projektna AES-GCM veza i obnova žive samo na poslužitelju. Upravitelj jednokratno odobrava vezu; članovi za svakodnevni rad koriste AdmiNova sesiju i zasebne modularne read/write ovlasti. Puni opis i granice: [NATIVE_MODULES.md](docs/NATIVE_MODULES.md). Povijesni fazni opisi slijede.

---

# Arhitektura
Next.js App Router, React, TypeScript strict; PostgreSQL pristup samo na poslužitelju. Tailwind CSS infrastruktura; Lucide ikone. Verzije su točno zaključane u package-lock.json.

- `src/app`: stranice i verzionirani API `/api/v1`.
- `src/lib/server`: konfiguracija, baza, spremnost i redigirani zapisi pogrešaka.
- `src/modules`: budući domenski moduli; trenutno nema poslovnih modula.
- `migrations`: nepromjenjive transakcijske SQL migracije.
- `scripts`: migracije i HTTP smoke provjere.
- `tests`: automatske provjere temelja.

Plan: organizacija → projekt → poslovni zapis. Poslužitelj provjerava sesiju, članstvo, dozvolu i aktivaciju modula. PostgreSQL RLS osigurava drugu granicu. Veza trenutnog migration ownera nije namijenjena budućim poslovnim zahtjevima. Auth i Storage koristiti kroz Supabase s korisničkim tokenom; service-role ključ nikada u pregledniku. Cross-domain prijava zahtijeva zasebne sesije i provjerene redirect adrese.

Nema izvođenja e-pošte ni trajnih poslova u web procesu. Budući worker je zaseban proces s redom poslova, idempotencijom i ograničenim ovlastima.
Shadcn/ui, Recharts, TanStack Table i React Hook Form dodaju se kada ih faza zahtijeva; nisu predstavljeni kao već implementirani.

## Trenutni tenant pristup
`GET /api/v1/projects` provjerava Bearer token prema konfiguriranom Supabase Auth endpointu, a zatim radi RLS upit pod adminpoint_user ulogom. Ne prima user_id ni org_id od klijenta. Host filtering vidi docs/DOMAINS.md. Nema javnog provisioning API-ja. `project:bootstrap` je privilegirani CLI za stvaranje nove organizacije, projekta i članstva već poznatog Supabase korisnika; ne stvara Auth račun ni platformskog superadministratora. Ponovno izvršavanje kreira novu organizaciju, ne raditi ga kao instalacijski seed.


Privatna pohrana faze 2: vidi docs/STORAGE.md. Jedinstvena SQL Editor nadogradnja: docs/sql/supabase-storage-setup.sql (uključuje 0004 i privatne Storage politike). Lokalno testirano; na stvarnom Supabase projektu primjena i end-to-end provjera još nisu potvrđene.
