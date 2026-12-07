# FormaPoint Portfolio: sve vrste datoteka do 50 MiB

Portfolio u AdmiNovi prihvaća sve neprazne formate do **50 MiB (52428800 bajta)**. Datoteka se šalje izravno privatnom FormaPoint Storageu kroz TUS, u dijelovima do 6 MiB, uz napredak, ponovne pokušaje, nastavak nakon kratkog prekida i otkazivanje. Velike datoteke ne prolaze kroz Vercel/Edge RAM niti kroz privremene bytea tablice AdmiNove. Stari prijenos datoteka narudžbe ostaje ograničen na 20 MiB.

## Ovlasti i dovršavanje

`POST /api/v1/projects/:id/portfolio/uploads` prihvaća samo male JSON metapodatke (do 64 KiB). Provjerava pouzdanu AdmiNova sesiju, domenu, projekt, content.write, aktivnu projektnu vezu i Source ADMIN. Klijent dobiva kratkotrajno odobrenje samo za jednu nasumičnu putanju, a ne Source korisnički/servisni JWT. Šifrirana potvrda veže dovršavanje uz korisnika, sesiju, projekt, vezu i izvorni identitet. Drugi korisnik/sesija ne može potvrditi tuđi prijenos; generički bridge ne dopušta nove start/complete/cancel postupke.

Nakon pohrane Source provjerava stvarnu Storage veličinu i application/octet-stream vrstu. Transakcijski RPC stvara točno jedan zapis u karanteni; ponovljena potvrda ne duplicira zapis. Otkazivanje ne uklanja već dovršeni rad. Sam prijenos ne daje pravo javne objave. Već izdana objektna Storage capability može ostati važeća do dva sata, ali opozvane lokalne ovlasti ili otkazana/istekla evidencija ne dopuštaju dovršavanje. Token se ne sprema u localStorage; nastavak nakon zatvaranja stranice nije implementiran.

CSP dopušta isključivo dodani poznati Source Storage upload put; poslovni REST/Auth i dalje ne dobivaju opće browser pristupe. Postoje najviše tri aktivna prijenosa po izvornom administratoru. Čišćenje isteklih nedovršenih objekata pokreće se pri novim prijenosima; nema tvrdnje da postoji pozadinski cron.

## Aktivacija izvora — 7.12.2026.

U FormaPoint projektu `heseilggogbtmqeuwlku` objavljene su samo funkcije `admin-tools` i `portfolio-download`, obje verzija 2 ACTIVE. Objavljeni izvor uspoređen je s lokalnim datotekama. Read-only SQL potvrđuje evidenciju prijenosa, početni/završni RPC i privatni bucket bez MIME ograničenja. Korisnik je prethodno primijenio SQL 0029 + 0030; ne treba ga ponovno pokretati.

Globalni Storage limit potvrđen je kao **52428800 bajta (50 MiB)**. Pokušaj postavljanja 1 GB odbijen je HTTP 402 zbog paketa; korisnik je odabrao zadržati 50 MB. Nema nadogradnje paketa ili naplate. Klijent, metadata API i Edge provjeravaju isti limit od 50 MiB. Primijenjena povijesna migracija 0030 zadržava viši DB/bucket strop od 1 GB, ali ne može zaobići globalno i aplikacijsko ograničenje.

[FormaPoint PR #4](https://github.com/nikolad4487-cell/formapoint/pull/4) sadrži usku izvornu promjenu; izvorni frontend ostaje u zasebnoj grani. AdmiNova koristi svoj klijent i postojeći INTEGRATION_ENCRYPTION_KEY, bez nove migracije svoje baze. Nije neovisno izveden stvarni upload poslovnim administratorskim računom.

## Provjera

AdmiNova: 54 unit, 29 domain/API/workflow provjera uključujući stvarni PostgreSQL i sintetički Source transport, produkcijski Next build i TypeScript. Provjereni su 50 MiB metapodaci, odbijanje većih veličina, vezivanje potvrde uz korisnika/sesiju, zabrana pristupa bez write ovlasti i odsutnost Source JWT-a u odgovoru.

Izvor: 74 Vitest, 21 Deno test sa 68 koraka, 471 izolirana PostgreSQL provjera, Deno/TypeScript provjera i produkcijska izgradnja. SQL paket primijenjen je dvaput u izoliranom testu. Chromium je prenio 32 MiB preko eksplicitno sintetičkog TUS endpointa, simulirao izgubljenu potvrdu dijela i nastavak s HEAD bez dupliciranih bajtova, provjerio napredak/otkazivanje i potvrdio da su aplikacijski HTTP zahtjevi sadržavali samo metapodatke. Nije izveden stvarni korisnički produkcijski upload.

Kompatibilnost pri aktivaciji: start najprije provjerava Source capability signal i SQL evidenciju. Ako novi backend još nije aktivan, samo datoteke do 20 MiB koriste prethodni privatni prijenos; postojeći PDF prijenosi ostaju dostupni. Veće datoteke ne prelaze na gigabajtni proxy nego dobivaju jasnu poruku da nadogradnja čeka aktivaciju. Browser test pokriva oba slučaja.

## Provjera dostupnosti i dijagnostika

GET na isti portfolio/uploads URL vraća ready/maxBytes/legacyMaxBytes bez promjene stanja prijenosa. Provjerava sesiju/projekt/content.write; cookie čitanje ne traži mutacijski Origin. Klijent provjerava dostupnost prije POST-a i unaprijed objašnjava aktivaciju. Sam POST zadržava 503 i code=portfolio_upgrade_required ako se Source status promijeni između provjere i početka. Kad backend nije aktivan, kompatibilan mali PDF provjerava se po prvih pet bajtova; ne-PDF ne ide na stari PDF-only endpoint i ne proizvodi dodatni 400. SQL, Source deploy i globalni Storage limit potvrđeni su kako je navedeno iznad.

Greška s tui-image-editor/chrome.storage/chrome.runtime iz dostavljenog stack izvora pripada Chrome proširenju, ne ovoj aplikaciji. Izolirani stvarni Chromium/Next cookie test nema pageerrors. Ikona i favicon redirect provjereni su kao 200/image/svg+xml.
