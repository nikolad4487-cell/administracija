# FormaPoint Portfolio: sve vrste datoteka do 1 GB

Portfolio u AdmiNovi prihvaća sve neprazne formate do **1 GB (1024 MiB / 1073741824 bajta)**. Datoteka se šalje izravno privatnom FormaPoint Storageu kroz TUS, u dijelovima do 6 MiB, uz napredak, ponovne pokušaje, nastavak nakon kratkog prekida i otkazivanje. Velike datoteke ne prolaze kroz Vercel/Edge RAM niti kroz privremene bytea tablice AdmiNove. Stari prijenos datoteka narudžbe ostaje ograničen na 20 MiB.

## Ovlasti i dovršavanje

`POST /api/v1/projects/:id/portfolio/uploads` prihvaća samo male JSON metapodatke (do 64 KiB). Provjerava pouzdanu AdmiNova sesiju, domenu, projekt, content.write, aktivnu projektnu vezu i Source ADMIN. Klijent dobiva kratkotrajno odobrenje samo za jednu nasumičnu putanju, a ne Source korisnički/servisni JWT. Šifrirana potvrda veže dovršavanje uz korisnika, sesiju, projekt, vezu i izvorni identitet. Drugi korisnik/sesija ne može potvrditi tuđi prijenos; generički bridge ne dopušta nove start/complete/cancel postupke.

Nakon pohrane Source provjerava stvarnu Storage veličinu i application/octet-stream vrstu. Transakcijski RPC stvara točno jedan zapis u karanteni; ponovljena potvrda ne duplicira zapis. Otkazivanje ne uklanja već dovršeni rad. Sam prijenos ne daje pravo javne objave. Već izdana objektna Storage capability može ostati važeća do dva sata, ali opozvane lokalne ovlasti ili otkazana/istekla evidencija ne dopuštaju dovršavanje. Token se ne sprema u localStorage; nastavak nakon zatvaranja stranice nije implementiran.

CSP dopušta isključivo dodani poznati Source Storage upload put; poslovni REST/Auth i dalje ne dobivaju opće browser pristupe. Postoje najviše tri aktivna prijenosa po izvornom administratoru. Čišćenje isteklih nedovršenih objekata pokreće se pri novim prijenosima; nema tvrdnje da postoji pozadinski cron.

## Aktivacija izvora

[FormaPoint PR #4](https://github.com/nikolad4487-cell/formapoint/pull/4) i zaseban paket sadrže usku nadogradnju Portfolija. U **FormaPoint** Supabase projektu `heseilggogbtmqeuwlku` treba:

1. Postaviti globalni Storage file-size limit na najmanje 1 GB; paket projekta mora podržavati tu granicu. Nije promijenjena naplata/paket.
2. Pokrenuti cijeli ažurirani SQL paket 0029 + 0030. Ne pokretati u AdmiNova bazi. Četiri rezultata trebaju biti true.
3. Objaviti `admin-tools` i `portfolio-download` sa svim novim zajedničkim datotekama pomoću `scripts/deploy-portfolio.mjs`. Ostale funkcije se ne objavljuju.

AdmiNova koristi postojeći INTEGRATION_ENCRYPTION_KEY i ne traži novu migraciju svoje baze. Korisnik je potvrdio primjenu SQL paketa. Objava Source funkcija i globalni Storage limit još nisu neovisno potvrđeni: pristupni token za objavu nije dostupan. Objava obrasca nije potvrda stvarnog produkcijskog prijenosa od 1 GB.

## Provjera

AdmiNova: 54 unit, 29 domain/API/workflow provjera uključujući stvarni PostgreSQL i sintetički Source transport, produkcijski Next build i TypeScript. Provjereni su 1 GB metapodaci, odbijanje većih veličina, vezivanje potvrde uz korisnika/sesiju, zabrana pristupa bez write ovlasti i odsutnost Source JWT-a u odgovoru.

Izvor: 74 Vitest, 21 Deno test sa 68 koraka, 471 izolirana PostgreSQL provjera, Deno/TypeScript provjera i produkcijska izgradnja. SQL paket primijenjen je dvaput u izoliranom testu. Chromium je prenio 32 MiB preko eksplicitno sintetičkog TUS endpointa, simulirao izgubljenu potvrdu dijela i nastavak s HEAD bez dupliciranih bajtova, provjerio napredak/otkazivanje i potvrdio da su aplikacijski HTTP zahtjevi sadržavali samo metapodatke. Nije izveden stvarni produkcijski upload od 1 GB.

Kompatibilnost pri aktivaciji: start najprije provjerava Source capability signal i SQL evidenciju. Ako novi backend još nije aktivan, samo datoteke do 20 MiB koriste prethodni privatni prijenos; postojeći PDF prijenosi ostaju dostupni. Veće datoteke ne prelaze na gigabajtni proxy nego dobivaju jasnu poruku da nadogradnja čeka aktivaciju. Browser test pokriva oba slučaja.

## Provjera dostupnosti i dijagnostika

GET na isti portfolio/uploads URL vraća ready/maxBytes/legacyMaxBytes bez promjene stanja prijenosa. Provjerava sesiju/projekt/content.write; cookie čitanje ne traži mutacijski Origin. Klijent provjerava dostupnost prije POST-a i unaprijed objašnjava aktivaciju. Sam POST zadržava 503 i code=portfolio_upgrade_required ako se Source status promijeni između provjere i početka. Kad backend nije aktivan, kompatibilan mali PDF provjerava se po prvih pet bajtova; ne-PDF ne ide na stari PDF-only endpoint i ne proizvodi dodatni 400. SQL potvrda korisnika zabilježena je, ali Source deploy i globalni Storage limit nisu neovisno potvrđeni.

Greška s tui-image-editor/chrome.storage/chrome.runtime iz dostavljenog stack izvora pripada Chrome proširenju, ne ovoj aplikaciji. Izolirani stvarni Chromium/Next cookie test nema pageerrors. Ikona i favicon redirect provjereni su kao 200/image/svg+xml.
