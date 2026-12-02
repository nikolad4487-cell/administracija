# AdmiNova

Samostalna poslovna aplikacija s organizacijama, projektima, modularnim ovlastima i povezanim vanjskim izvorima. Aktualni prioritet su svi moduli iz ranijih faza 5–9 i FormaPoint funkcije u zajedničkom AdmiNova sučelju.

AdmiNova uvodi 35 izvornih poslovnih modula i 78 tipiziranih evidencija, bez iframea i zasebnog FormaPoint UI builda. Temeljne evidencije i ključni postupci nisu potpuni ERP/CRM: napredni procesi i pozitivna provjera izvornog FormaPointa ostaju otvoreni. Točan opseg i aktivacija: [NATIVE_MODULES.md](docs/NATIVE_MODULES.md). Izvorna modularna verzija objavljena je na main/Vercel produkciji 2.12.2026. SQL je korisnik potvrdio; korisnik je potvrdio uključenu FormaPoint projektnu vezu, dok potpuni neovisni source poslovni E2E ostaje otvoren.

## Razvoj

Node.js 24, npm i PostgreSQL 17. Koristiti postojeći checkout.

```sh
npm ci --cache /tmp/adminpoint-npm
cp .env.example .env.local
# Postaviti vlastitu razvojnu bazu i javnu Supabase Auth konfiguraciju.
npm run db:migrate
npm run dev
```

Tajne unose se u ignoriranu `.env.local` ili sigurne varijable hostinga. Za projektne vanjske veze potreban je i serverski `INTEGRATION_ENCRYPTION_KEY`; upute su u dokumentu aktivacije. Poslovna baza mora biti migrirana prije objave novog koda. Health bez baze vraća 503; njegova spremnost nije dokaz rada cijelog proizvoda.

## Provjere

```sh
npm test
# TEST_DATABASE_URL mora biti zasebna testna baza čije ime završava _test.
npm run test:db
npm run test:domains
npm run test:storage
npm run build
npm run typecheck
npm start
# U drugom terminalu, uz konfiguriranu testnu bazu:
EXPECT_DATABASE=ready npm run test:smoke
```

`test:domains` uključuje transakcijske poslovne postupke i projektne ovlasti. `test:db` provjerava stvarni PostgreSQL RLS i ponovljivost SQL bundlea. Source HTTP testovi koriste izričito sintetički transport; ne potvrđuju vlasnikovu živu source prijavu. Skripta `scripts/native-modules-browser.cjs` namijenjena je lokalnoj testnoj bazi i postojećim sintetičkim Auth računima, nikad produkcijskoj poslovnoj bazi.

Već primijenjene migracije ne mijenjati. Operatorski SQL bundle za postojeći FormaPoint projekt u **AdmiNova bazi** generira `npm run db:export-native`; zatim koristiti [verify-native-modules.sql](docs/sql/verify-native-modules.sql). FormaPoint baza i repo ostaju odvojeni.

## Dokumentacija

- [Aktualni redoslijed](ROADMAP.md) i [stvarni napredak](DEVELOPMENT_PROGRESS.md).
- [Prihvaćeni zahtjevi](docs/REQUIREMENTS.md), [arhitektura](ARCHITECTURE.md), [sigurnost](SECURITY.md) i [objava](DEPLOYMENT.md).
- [Izvorni moduli i projektna veza](docs/NATIVE_MODULES.md), [Storage](docs/STORAGE.md), [autentifikacija](docs/PHASE_3.md) i [domene](docs/DOMAINS.md).

Stariji zapisi o ugrađenoj FormaPoint administraciji opisuju prethodnu objavu. Ona ne zadovoljava naknadni zahtjev za zajedničkim izvornim AdmiNova modulima.
