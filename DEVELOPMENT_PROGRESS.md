# Napredak razvoja

Ažurirano: 29.11.2026. Potpuni zahtjevi: docs/REQUIREMENTS.md.

| Faza | Opis | Status |
|---|---|---|
| 1 | Kreiranje novog projekta | testirano (temelji) |
| 2 | Centralizirana arhitektura i baza podataka | nije započeto |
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

## Granica sljedeće faze
Faza 2 još nije implementirana. Potrebni su stvarni testovi izolacije s dvije organizacije, članstva, RBAC, verificirane domene i privatna pohrana. Baza faze 1 sadrži isključivo infrastrukturu. Ne tvrditi da je aplikacija spremna za poslovne podatke.

Svaka pojedinačna funkcionalnost iz faza 2–12 i modula 1–30 navedenih u docs/REQUIREMENTS.md ima status **nije započeto**. Nema aktivnih integracija ili administratorskog računa. Za napredak dalje obavezni su odvojeni fazni commitovi i sigurnosna regresija.
