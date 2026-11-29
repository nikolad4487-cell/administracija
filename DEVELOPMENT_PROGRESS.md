# Napredak razvoja

Ažurirano: 29.11.2026. Potpuni zahtjevi: docs/REQUIREMENTS.md.

| Faza | Opis | Status |
|---|---|---|
| 1 | Kreiranje novog projekta | testirano (temelji) |
| 2 | Centralizirana arhitektura i baza podataka | u izradi |
| 3 | Autentifikacija i korisničko sučelje | nije započeto |
| 4 | Superadministracija i modularni sustav | nije započeto |
| 5 | CRM i poslovna administracija | nije započeto |
| 6 | ERP, financije i poslovanje | nije započeto |
| 7 | Zaposlenici, organizacija i projekti | nije započeto |
| 8 | Korisnička podrška i portali | nije započeto |
| 9 | Automatizacija, izvještaji i napredne funkcionalnosti | nije započeto |
| 10 | Sigurnost, lokalizacija i testiranje | nije započeto |
| 11 | Integracija FormaPointa | nije započeto |
| 12 | Završno testiranje i domene | nije započeto |

## Faza 1 — evidencija
- Struktura Next.js/React/TypeScript, zaključane ovisnosti: testirano.
- Razvojno pokretanje i produkcijska izgradnja: implementirano; produkcijski HTTP server testiran lokalno. Razvojni server također prošao HTTP smoke; HMR i vizualni prikaz nisu posebno testirani u pregledniku.
- Konfiguracija, .env.example, API, sigurnosna zaglavlja, redigirani logovi: testirano.
- PostgreSQL migracije: testirano izvršavanje i ponavljanje; izmijenjeni checksum ispravno odbijen.
- Četiri automatska testa: 4 prošla, 0 neuspjelih/preskočenih.
- Build, TypeScript: prošli. npm audit --omit=dev: 0 prijavljenih ranjivosti.
- HTTP smoke: početna stranica/hr jezik/zaglavlja i API bez baze (503) te s migriranom bazom (200): prošlo.
- CI konfiguracija: implementirano; GitHub Actions se još nije izvršio.
- Dokumentacija, roadmap i originalni zahtjevi: implementirano.
- Početni pregled inspiracija: implementirano; detaljna službena dokumentacija nije dostupna na mreži, analiza prije poslovnih faza ostaje otvorena.
- Produkcijska objava, Supabase projekt i obnova nove cloud instance: nije započeto; ništa nije objavljeno niti kupljeno.

## Faza 2 — stvarni status
- Organizacije/projekti, vlastiti branding/lokalizacija, standalone/adapter način: implementirano; baza testirana.
- Profili, članstva, uloge, ovlasti, moduli/aktivacije, postavke, integracijski metapodaci, obavijesti, audit, sigurnosni događaji, automatizacijske definicije: implementirano kao temeljna struktura. Nema izvršavanja integracija/automatizacija.
- RLS/poslužiteljski tenant kontekst i složeni FK-ovi: testirano na dvije sintetičke organizacije i tri projekta.
- Stvarni PostgreSQL sigurnosni suite: 16 pojedinačnih provjera + roditeljski test prošli (runner 17/17). Sintetički podaci vraćeni rollbackom.
- Jedinični testovi: 6/6 prošlo; build/TypeScript prošli; HTTP smoke i odbijanje anonimnih/krivotvorenih projektnih zahtjeva prošli.
- Domene: operatorsko dodavanje/status/deaktivacija i stvarni DNS TXT verifier implementirani; normalizacija i TXT usporedba testirane; aktivacija na stvarnoj korisničkoj domeni nije testirana. DNS nije mijenjan.
- Login branding: samo metapodaci; prikaz prijave i cross-domain host-only sesije nisu započeti (faza 3). Nijedan cookie se ne dijeli između nepovezanih domena.
- Dokumentni metapodaci: RLS i aktivacija modula testirani; privatni Storage, potpisani download i upload još nisu implementirani.
- Kontrolirani projekt bootstrap CLI: implementirano i izvršeno na sintetičkoj testnoj bazi; domain add/status/deactivate također izvršeni; nije javna registracija ni platform superadmin.
- Supabase pozitivni API/Auth/Storage tok: blokiran za provjeru dok razvojni projekt nije sigurno konfiguriran u cloud procesu. DATABASE_URL, Supabase URL/publishable key i CENTRAL_APP_HOSTS trenutačno nisu postavljeni; .env.local ne postoji. Lokalna PostgreSQL testna baza radi. Postavke u Vercelu ne prenose se ovamo.
- Migracije na stvarni Supabase: nisu izvršene. Produkcijska objava ove promjene nije izvršena.

Faza 2 nije završena. Ne prelaziti u fazu 3 dok ne budu dovršeni privatna pohrana i preostale odgovarajuće provjere. Faze 3–12 i njihovi poslovni moduli nisu započeti. FormaPoint i SkoleHR nisu dirani.

## Priprema za Supabase SQL Editor
Dodan i lokalno testiran izvoz `docs/sql/supabase-setup.sql` i generator `npm run db:export-sql`. Prvo i ponovljeno izvršavanje na zasebnoj PostgreSQL bazi prošli su; tenant testovi izvršeni na instalaciji nastaloj iz te datoteke. Stvarno Supabase izvršavanje nije potvrđeno. HTTPS Auth settings provjera prethodno je vratila 200; izravni PostgreSQL TCP pristup cloud okruženja ostaje nedostupan. Time faza 2 nije završena.
