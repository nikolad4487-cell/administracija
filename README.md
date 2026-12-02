# AdmiNova
Samostalna poslovna platforma. Trenutno se implementira faza 1; nije dovršen ERP/CRM.

## Razvoj
Node.js 24, npm, PostgreSQL 17 za migracije. Koristiti postojeći checkout.
```sh
npm ci --cache /tmp/adminpoint-npm
cp .env.example .env.local
# Postaviti DATABASE_URL prema vlastitoj lokalnoj PostgreSQL instanci.
npm run db:migrate
npm run dev
```
Bez DATABASE_URL početna stranica radi, a `/api/v1/health` vraća 503 i `not_configured`.
Baza bez migracija vraća 503. Migrirana baza vraća 200. To provjerava infrastrukturu, ne sigurnost budućih modula.

## Provjere
```sh
npm test
npm run build
npm run typecheck
npm start
# u drugom terminalu; izostaviti EXPECT_DATABASE za provjeru bez baze
EXPECT_DATABASE=ready npm run test:smoke
```
`npm run db:migrate` može se ponoviti. Već primijenjene migracije ne mijenjati.

Vidi ROADMAP.md, DEVELOPMENT_PROGRESS.md, ARCHITECTURE.md i DEPLOYMENT.md.
Izvorni zahtjev: docs/REQUIREMENTS.md. Produkcija nije objavljena.

## Faza 2
Privatni multi-tenant PostgreSQL model, RLS i kontrolirani operatorski alati su implementirani. Faza još nije završena: stvarni Supabase Auth/Storage i hosting prilagođenih domena nisu validirani.

```sh
# Samo zasebna testna baza (ime mora završavati _test)
DATABASE_URL=... npm run db:migrate
TEST_DATABASE_URL=... npm run test:db
# Kontrolirani operator; postojeći Supabase user UUID
npm run project:bootstrap -- USER_UUID "Organizacija" "Projekt"
```
Domene: docs/DOMAINS.md. Projektni read API: `/api/v1/projects`, zahtijeva provjeren Bearer token i eksplicitni CENTRAL_APP_HOSTS ili verificiranu projektnu domenu. Bez prijave vraća 401. Pozitivna provjera zahtijeva sigurno konfiguriran zaseban razvojni Supabase projekt.


Privatna pohrana faze 2: vidi docs/STORAGE.md. Jedinstvena SQL Editor nadogradnja: docs/sql/supabase-storage-setup.sql (uključuje 0004 i privatne Storage politike). Lokalno testirano; na stvarnom Supabase projektu primjena i end-to-end provjera još nisu potvrđene.


Registar modula i osnovni dokumentni UI (objavljeno i testirano): [docs/PHASE_4.md](docs/PHASE_4.md). Inventar FormaPoint funkcionalnosti i budućeg adaptera: [FORMAPOINT_INTEGRATION.md](FORMAPOINT_INTEGRATION.md).


FormaPoint read-only povezivanje (pripremljeno; čeka SQL i source prijavu): [upute](FORMAPOINT_INTEGRATION.md). AdmiNova SQL: docs/sql/supabase-formapoint-setup.sql; provjera: docs/sql/verify-supabase-formapoint.sql.

Potpuna FormaPoint administracija (lokalno implementirano, čeka migraciju 0008 i produkcijsku provjeru): [aktivacija i granice](docs/FORMAPOINT_ADMINISTRATION.md). Build automatski reproducibilno instalira i gradi administratorsku integracijsku komponentu; njezini testovi: `npm run test:formapoint-ui`.
