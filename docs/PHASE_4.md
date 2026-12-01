# Faza 4 — registar modula (prvi dio, nije dovršena)

Na korisnikov zahtjev od 1.12.2026. počinje priprema modula za FormaPoint prije zatvaranja preostalih zadataka faze 3. Faza 3 ostaje u izradi; ostale superadministratorske funkcije faze 4 nisu proglašene završenima.

## Implementirano
- Migracija 0006 dodaje opise, kategorije, ikone, status, razvojnu fazu, ovisnosti i potrebne ovlasti globalnog registra. Ukupno 37 zapisa: trenutačno dostupan osnovni modul Dokumenata, a poslovni moduli i FormaPoint adapter imaju status planned. Neimplementirani moduli ne mogu se uključiti niti imaju lažne akcije.
- Projektna stranica Moduli: stvarni DB katalog, pretraživanje, statusi i kontrolirano uključivanje/isključivanje dostupnog modula. Svaki projekt ima vlastite aktivacije.
- Promjena traži project.read + project.manage; ove ovlasti se ne dodjeljuju automatski migracijom. Obični član može pregledati katalog. Postojeći operatorski project:bootstrap može stvoriti zaseban projekt i administratorsko članstvo nakon provjere stvarnog korisnika. To nije javni provisioning niti platform-level superadmin.
- SQL SECURITY DEFINER funkcija ima fiksni search_path, provjerava stvarnog aktera, status projekta/članstva/profila, ovisnosti i obrnute ovisnosti. Advisory lock po projektu serijalizira promjene modula. Aplikacijska uloga nema izravan INSERT/UPDATE u aktivacije niti pravo uređivanja kataloga. Audit bilježi aktera i promjenu. Podatci isključenog modula se ne brišu.
- Dokumenti: vlastiti projektni prikaz, stvarni popis available datoteka, pretraživanje naziva, stranice po 30 uz cursor, obrazac prijenosa i kratkotrajno potpisano preuzimanje s izvornim nazivom datoteke. Pending zapisi se ne prikazuju kao uspješni prijenosi.
- Cookie autentifikacija dokumentnih API-ja koristi postojeći HttpOnly token isključivo na serveru i traži isti Origin za mutacije. Postojeći Bearer klijenti ostaju podržani; eksplicitni nevaljani Bearer nikad ne prelazi na cookie. Ostaju provjere hosta, MFA/sesije, tenant/RLS-a, dokumentnih ovlasti i uključenog modula. Dokumentni URL i navigacija nedostupni su ako modul ili ovlast nedostaju.
- Vrste/veličina i backend lifecycle ostaju iz faze 2: TXT/CSV/PDF/PNG/JPEG do 2 MiB, nepromjenjiv identitet, bez korisničkog overwritea/brisanja. Ovo nije kompletan DMS: mape, odobravanja, verzije, OCR, DOCX/XLSX i malware skeniranje nisu implementirani.

## SQL i objava
Prije objave ovog koda u istom razvojnom Supabase SQL Editoru kao postgres pokrenuti cijeli docs/sql/supabase-modules-setup.sql, pa docs/sql/verify-supabase-modules.sql. Svi stupci provjere moraju biti true. Očekuje se šest checksum migracija, uključujući 0006_module_registry.sql; 0001–0005 se ne mijenjaju. Regeneriranje: npm run db:export-modules.

Nema FormaPoint DB migracija, spajanja korisnika, preuzimanja stvarnih poslovnih zapisa, promjene DNS-a ili poziva naplate/e-pošte. Tajne ne trebaju za primjenu ovog SQL-a. Obnova prethodne verzije koda ne zahtijeva destruktivno brisanje novih kataloških stupaca ili podataka.

## Provjereno i granice
Lokalni PostgreSQL: 32 DB rezultata (uključujući 6 novih provjera i roditeljski test modula), 16 Storage contract i 10 domain/role rezultata. Unit: 25. Build/TypeScript prošli. Read-only SQL verifikacija vratila je sve true.

Lokalni produkcijski Next.js i PostgreSQL uz pravi Supabase Auth račun B prošli su browser test kataloga, nedostupnosti planiranih akcija, stvarnog uključivanja/isključivanja, dokumentnog prikaza, zabrane isključenog API-ja/URL-a, cookie CSRF-a, nevaljanog Bearera uz valjani cookie i mobilnog izgleda. Izvorna aktivacija vraćena i sesija odjavljena. Ispravljeno prelijevanje file inputa na 390px. Prošla je i prethodna desktop/mobile regresija projekta/profila/obavijesti/tema/odjave. Ponovljiva skripta: scripts/modules-browser.cjs (isključivo loopback). Pozitivni cookie upload/download naknadno je potvrđen na Vercelu; vidi zapis objave niže. Ovdje nije poslan dokument u FormaPoint, niti se lokalni DB metadata test predstavlja kao stvarni Storage prijenos. Raniji Bearer end-to-end prijenos iz faze 2 nije zamjena za novu provjeru browser/cookie prijenosa nakon ove objave.

## FormaPoint i preostalo
FORMAPOINT_INTEGRATION.md i docs/formapoint-feature-map.json bilježe pronađene rute, funkcije, izvorne tablice, pravila cijena/plaćanja/promocija i vlasništvo podataka. Adapter je planned i nije povezan. Potrebna je potvrda da pronađeni izvorni commit odgovara korisnikovu Vercelu prije stvarnog povezivanja.

Preostaju ostatak superadministracije (organizacije/projekti/domene, korisnici, sigurnosni događaji, konfiguracija održavanja i backup), konfiguracije modula po vrsti poslovanja, vlastite postavke modula, stvarni CRM/katalog/narudžbe/financije/komunikacija/sadržaj i ostali poslovni prikazi. Ne postoji tvrdnja da su svi moduli ili cijela faza 4 dovršeni.


## Potvrđena objava i stvarni dokumentni tijek
Korisnik je potvrdio SQL primjenu/verifikaciju; 63225bf prenesen je na main, a nova aplikacija potvrđena je na Vercelu. Health 200/ready/connected. `MODULE_TEST_URL=https://administracija-seven.vercel.app ALLOW_TEST_DOCUMENT_UPLOAD=1 NODE_USE_ENV_PROXY=1 npm run test:modules:live` prošao je:
- katalog i realne planned/available statuse, tuđi projekt 404, odbijanje promjene bez project.manage (ili odbijanje planiranog modula za managera);
- cookie upload s finalizacijom, popis/pretraživanje stvarnog available dokumenta, invalid cursor 400, kratko potpisano preuzimanje s izvornim nazivom i identičnim bajtovima;
- tuđe/isključene dokumente, cookie CSRF na modulima/uploadu/potpisivanju, eksplicitni invalid Bearer bez cookie fallbacka;
- objavljeni prikaz dokumenata A i zabranu dokumentnog URL-a B uz isključeni modul.

Test namjerno ostavlja jedan privatni sintetički dokument za operatorsko čišćenje i ne mijenja aktivacije stvarnog projekta, korisničke lozinke, e-poštu ili naplatu. Pozitivni HTTP cookie i Storage tijek potvrđen je; interaktivni browser test ostaje lokalni zbog prethodno dokumentirane cloud proxy CA prepreke. Nema tvrdnje da su CRM/narudžbe/financije ili FormaPoint adapter dovršeni. Upravljanje aktivacijama i dalje zahtijeva postojeću project.manage ovlast; ona nije automatski dodijeljena testnim korisnicima.

Na istoj novoj Vercel verziji prošao je i APP_TEST_URL test:storage:live: izravni Supabase Storage i postojeći Bearer klijenti, tenant/modul/anon zabrane, istek potpisa te Next.js upload/finalizacija/preuzimanje. Time je potvrđena kompatibilnost ranijeg API-ja nakon dodavanja cookie podrške. Cookie i Bearer smoke testovi zajedno su dodali dva privatna sintetička available dokumenta za naknadno operatorsko čišćenje.
