# FormaPoint Portfolio: sve vrste datoteka

Korisnikov zahtjev od 7.12.2026. obuhvaća Portfolio u povezanom FormaPoint sustavu. Obrazac AdmiNove više ne filtrira datoteke na PDF; zadržava ograničenje od 20 MiB i postojeći projektni prijenos, ovlasti i karantenu.

## Obvezna nadogradnja izvora

Stari FormaPoint backend zasebno provjerava PDF potpis i ima PDF-only Storage MIME postavku. Promjena obrasca sama ne omogućuje ostale datoteke. Pripremljena je uska promjena izvora u [FormaPoint PR #4](https://github.com/nikolad4487-cell/formapoint/pull/4), grana `fix/portfolio-any-file-type`, commit `a4ae3ba`:

- admin-tools prihvaća sve neprazne formate do 20 MiB, čuva bajtove i sigurnu završnu ekstenziju pod nasumičnim nazivom; sprema application/octet-stream.
- Migracija 202612070029 dopušta sve MIME vrste samo u postojećem privatnom portfolio-files spremniku. Ne mijenja poslovne zapise, korisnike ili ostale spremnike.
- portfolio-download zadržava postojeće ovlasti i prava objave te traži preuzimanje privremenom poveznicom.
- Početni status ostaje quarantined, published=false, publication_rights=false. Promjena ne uvodi automatski antivirus ili automatsko odobrenje.

Aktivacija je u **FormaPoint** Supabase projektu `heseilggogbtmqeuwlku`, ne u AdmiNova projektu: primijeniti SQL i objaviti dvije funkcije pomoću `scripts/deploy-portfolio.mjs`. Pripremljen samostalni ZIP sadrži točan izvor dviju funkcija i njihove zajedničke ovisnosti, deploy skriptu, SQL i upute. Ne koristiti široki deploy:admin za ovu promjenu.

## Provjera i granice

AdmiNova: 54 unit provjere, uključujući stvarni render obrasca bez accept filtra, produkcijski Next build i TypeScript. Izvor: 74 Vitest provjere, 19 Deno testova sa 63 koraka, 463 izolirane PostgreSQL provjere i puna produkcijska izgradnja. Testovi provjeravaju ZIP prijenos kroz ADMIN handler, različite formate/veličinu/točne bajtove, zabranu kupcu, karantenu i download opciju. Auth i Storage transport u Deno testovima su eksplicitno sintetički.

Produkcijska FormaPoint SQL/funkcijska aktivacija i stvarni non-PDF upload još nisu potvrđeni: Cloud nema SUPABASE_ACCESS_TOKEN za objavu funkcija niti pristupni token Management API-ja. Korisnik je zamoljen za spremanje pristupnog tokena u sigurne varijable ili ručnu aktivaciju paketa; tajne ne slati u chat. Ne predstavljati objavu AdmiNova obrasca kao dovršenu backend aktivaciju.
