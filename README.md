# AdminPoint 360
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
