# Faza 3 — autentifikacija i radni prostor (u izradi)

## Implementirano
- Prijava ostaje stvarna Supabase password autentifikacija. Verificirani JWT subject daje identitet; klijentski user_id nije prihvaćen.
- HttpOnly host-only access i refresh cookies, Secure/__Host- u produkciji, SameSite=Lax. Nema tokena u localStorageu ili propsima klijentskih komponenti.
- Refresh endpoint radi rotaciju kroz Supabase i provjerava app sesijski registar. Pristupni cookie najviše sat vremena, refresh cookie sedam dana; obnova dok je radni prostor otvoren svakih deset minuta, nakon isteka preko /session. Supabase projektne postavke mogu dodatno ograničiti trajanje.
- Registry auth_sessions i profiles.sessions_revoked_before blokiraju registrirane opozvane sesije i već izdane starije JWT-ove. Globalna odjava poziva i Supabase global logout; neuspjeh pružatelja vraća neuspjeh, ne glumi potpunu odjavu. Lokalna odjava označava vlastitu app sesiju opozvanom i briše oba cookieja.
- Provjera blokiranog profila na svakom API/autentifikacijskom zahtjevu. Profil se može stvoriti nakon stvarne Auth prijave, ali ne dodjeljuje članstva/uloge. Samostalno se može mijenjati samo display_name (kolumni grant + RLS). Korisnik ne može sam ukloniti blokadu ili pomaknuti cutoff.
- auth_events bilježi uspjele prijave, odjavu i promjenu lozinke bez e-mailova, tijela zahtjeva ili tokena. Neuspjeli neidentificirani pokušaji još nemaju trajan auth događaj; nema tvrdnje da je pun sigurnosni audit dovršen.
- Promjena lozinke zahtijeva trenutnu provjerenu sesiju i ponovni unos trenutačne lozinke. Nova lozinka minimalno 12 znakova; nakon uspjeha opoziv app sesija i pokušaj globalne provider odjave. Prikazuje se stvarno stanje ako je lozinka promijenjena, a odjava ne uspije. Taj tok nije testiran stvarnim mijenjanjem korisničkih lozinki.
- MFA: /mfa omogućuje stvarni Supabase TOTP enrolment (QR/ručni ključ), provjeru koda, prijavu drugim faktorom i uklanjanje vlastitog autentifikatora. Prijava lozinkom uz verificiran faktor daje samo petominutni HttpOnly pending cookie; poslovni API traži AAL2. Uklanjanje verificiranog faktora također traži AAL2. Ključ se prikazuje samo prilikom dodavanja, ne zapisuje se u bazu/logove aplikacije. Podržan je TOTP; drugi tipovi faktora nemaju UI.
- Radni prostor: responzivna sklopiva navigacija, gornja traka, organizacija/projekt, pretraživanje dostupnih projekata, aktivirani moduli, vlastite obavijesti, profil, aktivnost prijava, odjava, svijetla/tamna/sistemska tema i stanja praznog sadržaja/pogreške. Sve kartice prikazuju stvarne PostgreSQL zapise, bez demo statistika. Izbor projekta provjerava se poslužiteljski i RLS-om; tuđi ID vraća notFound. Popis je zasad ograničen na prvih 100 dopuštenih projekata.

## Obavezna SQL priprema prije objave koda
U istom razvojnom Supabase projektu kao postgres pokrenuti cijeli docs/sql/supabase-auth-setup.sql. Očekuje se pet migracija, uključujući 0005_auth_sessions.sql. Izvoz se regenerira s npm run db:export-auth, prethodni checksumovi se provjeravaju i migracije preskaču. Nema resetiranja korisnika ili poslovnih tablica. Potom objaviti ovaj commit na GitHub/Vercel i ponovno testirati.

Korisnik je potvrdio SQL 0005 i pripremljeni dio faze 3 je objavljen na Vercelu. Nova aplikacija namjerno ovisi o auth_sessions i cutoff stupcu; njihovo odsustvo ne zaobilazi ovlasti. Stare sesije bez refresh cookieja mogu zahtijevati novu prijavu.

## Provjereno
- npm test: 25 jediničnih testova, uključujući MFA fail-closed, cutoff, bounded JSON i ranije sigurnosne provjere.
- test:db: 25 rezultata, uključujući 7 provjera profila/sesija i roditeljski test uz prethodnu tenant regresiju.
- test:domains: 10 rezultata; test:storage: 16 rezultata; build i TypeScript prošli.
- SQL Editor bundle ponovljeno izvršen lokalno s istim checksumovima, pet migracija.
- npm run test:auth:live protiv lokalnog Next.js + lokalnog PostgreSQL-a s pravim Supabase Auth računima: oba login cookieja, radni prostor, spremanje/vraćanje profila, stvarna rotacija refresh tokena, globalni opoziv A i stari cookie/refresh, neovisnost B i lokalna odjava B prošli. Nije promijenjena nijedna lozinka niti poslana e-pošta. Test globalne odjave opozvao je Supabase sesije sintetičkog računa A.
- Stvarni Vercel test prijave, refresh rotacije, profila i lokalne/globalne revokacije prošao je. Vizualni Chromium test prošao je na lokalnoj aplikaciji i lokalnoj bazi s pravim Supabase računom, na 1440×1000 i 390×844. Nova promjena lozinke nije testirana mutacijom stvarnih lozinki.

## Preostali opseg faze 3
Kontrolirana registracija/pozivnice i pravila potvrde e-maila, stvarna konfiguracija i end-to-end provjera e-mail oporavka, administratorska blokada korisnika i članstva kroz UI, lista svih sesija s pojedinačnim opozivom, distribuirani rate limiting i trajno evidentiranje neuspjelih prijava. Javna registracija/superadmin signup nisu dodani. Potrebna je sigurna konfiguracija slanja e-pošte i redirect adresa prije testiranja poštanskih tokova; nijedna poruka nije poslana.

Napredna globalna tražilica kroz aktivirane module, omiljeni moduli, prilagodljive dashboard kartice, kanban, kalendar, grafikoni, napredno filtriranje/sortiranje/straničenje i masovne akcije nisu prikazani kao gotovi. Poslovni moduli iz kasnijih faza nisu stvoreni kao lažni linkovi ili nefunkcionalni gumbi. Faza 3 nije završena.

Provjerene stvarne Supabase postavke: disable_signup=false i mailer_autoconfirm=false. Provider dakle dopušta registraciju i zahtijeva potvrdu e-maila; aplikacija zasad nema javni signup obrazac. To se ne predstavlja kao implementiran invitation-only režim. Nova potvrđena Auth prijava dobiva samo vlastiti profil, bez organizacije, projekta ili administratorskih ovlasti. Završna registracijska/pozivnička politika dio je preostalog rada faze 3.

## Potvrđena objava i provjere nakon migracije
`AUTH_TEST_URL=https://administracija-seven.vercel.app ALLOW_TEST_SESSION_REVOCATION=1 NODE_USE_ENV_PROXY=1 npm run test:auth:live` prošao je na stvarnom Vercelu: login oba korisnika, zaštićeni workspace, save/restore vlastitog profila, stvarni refresh, globalni opoziv A i odbijanje starog access/refresh cookieja, očuvani pristup B i lokalna odjava B. Nisu slane poruke ni mijenjane lozinke; testne sesije su odjavljene.

Preglednik: Playwright 1.65.1 + postojeći /usr/bin/chromium, lokalni produkcijski Next.js i PostgreSQL uz stvarni Supabase login B. Provjereni projekti, profil, obavijesti, promjena teme i mobilna navigacija/odjava. Ispravljeni su uski sidebar/select i dodani aria-label/expanded nazivi. Nema horizontalnog prelijevanja dokumenta na 390px. Screenshotovi su privremeni /tmp/adminova-workspace-desktop.png i /tmp/adminova-workspace-mobile.png, sa sintetičkim podacima. Direktni browser pregled Vercela blokirala je nepoznata CA cloud proxyja; TLS provjera nije isključena. To nije problem certifikata same aplikacije niti zamjena za potpunu WCAG reviziju.

Ponovljiv lokalni browser check je scripts/workspace-browser.cjs; Playwright je testni alat instaliran izvan checkouta u /tmp/adminova-browser-check. Za izvođenje potreban je lokalni server na 3033, lokalni projekt testnog korisnika B i njegove sigurne runtime varijable. Ne zapisivati lozinke u skriptu.


## Nastavak 1.12.2026. — MFA i priprema oporavka
Lokalni produkcijski Next.js i PostgreSQL uz pravi Supabase Auth račun B prošli su `MFA_TEST_URL=http://127.0.0.1:3037 NODE_USE_ENV_PROXY=1 npm run test:mfa:live`: dodavanje i potvrda TOTP-a, pristup AAL2 profilu, odbijanje password-only sesije i pogrešnog koda, nova potpuna MFA prijava te uklanjanje testnog faktora. Test ne ispisuje tajne; račun je vraćen bez testnog autentifikatora. Ispravljen je stvarni Supabase XML QR format veći od 400 KB; payload je ograničen na 1 MiB, a neuspjeli enrolment format pokušava očistiti novostvoreni faktor.

Storage SQL sada dodatno provjerava stvarne `auth.mfa_factors`, JWT AAL, vrijeme izdavanja/cutoff i opozvani session_id. Lokalni SQL contract testovi potvrđuju zabrane za AAL1 uz verificiran MFA, opozvanu sesiju čak i uz noviji AAL2 JWT, stari JWT i nevaljane/nedostajuće claimove. Postojeće tenant/modul/anon zabrane ostaju provjerene. Već izdana potpisana poveznica vrijedi do isteka (najviše 60 sekundi).

**Prije objave ovog nastavka** u istom Supabase SQL Editoru kao postgres pokrenuti cijeli `docs/sql/supabase-storage-setup.sql`, zatim `docs/sql/verify-supabase-storage.sql`; svi verifikacijski stupci moraju biti true, uključujući `mfa_and_session_guards_present`. Bundle ponavlja postojeće checksum migracije 0001–0005 i zamjenjuje Storage helper, bez resetiranja korisnika/podataka. Ovo je nova obavezna Storage nadogradnja iako je 0005 već primijenjena. Korisnik je 1.12.2026. potvrdio primjenu i provjeru nadogradnje; commit fee9271 prenesen je na main, a nove MFA/recovery rute potvrđene su na Vercelu.

Pripremljeni su /forgot-password, /auth/callback i /reset-password: PKCE S256, HttpOnly verifier i zasebni kratkotrajni recovery cookie, provjera stvarnog recovery AMR-a, MFA ako je uključen, promjena lozinke i opoziv sesija. Oporavak je zadano isključen (`AUTH_RECOVERY_ENABLED=false`); stranica tada jasno prikazuje nedostupnost i nema obrasca za slanje. Zastavica je konfiguracija, nije tajna. Za aktivaciju treba u Supabase Auth URL Configuration postaviti Site URL aplikacije i točan dopušteni redirect `https://administracija-seven.vercel.app/auth/callback`, provjeriti dostavu e-pošte i kvote. Poveznicu treba otvoriti u istom pregledniku zbog PKCE cookieja. Ne uključivati zastavicu prije potvrde postavki i kontrolirane provjere e-mail toka. Izgubljeni TOTP ne zaobilazi se e-mail oporavkom; potreban je zaseban operatorski postupak koji još nije implementiran.

Prošle su HTTP provjere CSRF-a sva tri nova mutacijska API-ja, neautenticiranog MFA/reset pristupa, isključenog recovery endpointa/obrasca i callbacka bez PKCE cookieja. Nije poslana nijedna poruka niti promijenjena lozinka. Pozitivan e-mail/callback/reset tok još nije end-to-end provjeren. Faza 3 nije završena.

Regresijski `test:auth:live` nakon MFA promjena prošao je na lokalnoj aplikaciji i bazi s pravim Supabase računima: profil save/restore, refresh, globalni A opoziv, B izolacija i lokalna odjava. Dodatni mobilni Chromium test na 390×844 potvrdio je prikaz stvarnog Supabase QR-a, dostupnost polja koda i izostanak horizontalnog prelijevanja. Browserov nepotvrđeni testni faktor uklonjen je i sesija odjavljena; QR/ključ nisu snimani u screenshotove.


## MFA objavljen i provjeren na Vercelu — 1.12.2026.
Nakon korisničke potvrde Storage SQL-a commit fee9271 prenesen je na GitHub main i aplikacija je preuzela nove rute. Health je ready/connected. Prošli su:
- `APP_TEST_URL=https://administracija-seven.vercel.app NODE_USE_ENV_PROXY=1 npm run test:storage:live`: izravni Storage i Next.js upload/finalizacija/preuzimanje te tenant/modul/anon zabrane i istek potpisa. Svako izvođenje dodaje jedan privatni sintetički available dokument za naknadno operatorsko čišćenje.
- `AUTH_TEST_URL=https://administracija-seven.vercel.app ALLOW_TEST_SESSION_REVOCATION=1 VERIFY_STORAGE_REVOCATION=1 NODE_USE_ENV_PROXY=1 npm run test:auth:live`: dva korisnika, profil save/restore, refresh, lokalni/globalni opoziv, neovisnost B i izravno odbijanje starog app JWT-a u Supabase Storageu nakon opoziva A.
- `MFA_TEST_URL=https://administracija-seven.vercel.app MFA_TEST_ACCOUNT=A ALLOW_TEST_MFA=1 VERIFY_STORAGE_MFA=1 NODE_USE_ENV_PROXY=1 npm run test:mfa:live`: postojeći sintetički A, TOTP enrolment/verify, AAL2 profil, password-only/krivi kod zabrana i potpuna nova MFA prijava. Isti stvarni privatni objekt prije MFA dopušta pristup; nakon potvrde faktora AAL1 je odbijen, AAL2 dopušten. Testni faktor uklonjen i sesije odjavljene. Test odbija postojeći verificirani MFA; ne uklanja korisnikov prethodni autentifikator.
- Objavljene rute odbijaju cross-origin mutacije, neautenticirani MFA pristup i callback bez PKCE cookieja. Recovery obrazac na Vercelu je isključen. Nisu slane poruke niti mijenjane lozinke.

Testne opcije VERIFY_STORAGE_REVOCATION i VERIFY_STORAGE_MFA namijenjene su samo istom Supabase testnom projektu kao app i poznatom Storage fixtureu; nisu testovi protiv nepovezane lokalne baze. Zadani MFA račun ostaje B, A se bira samo iz postojećeg manifesta. Pozitivan e-mail recovery i preostali opseg faze 3 i dalje su otvoreni.


### Otvaranje projekta
`/workspace` je popis projekata, a `/workspace?project=<id>` otvara pregled odabranog projekta: podaci iz baze, aktivirani moduli i pristup obavijestima. Kartica i selector otvaraju ovaj prikaz; Svi projekti vraća na popis. Ovlasti se i dalje provjeravaju poslužiteljski, tuđi projekt vraća 404. To nije gotova superadministracija ili poslovni modul. `scripts/workspace-browser.cjs` provjerava otvaranje kartice, obavijesti, povratak, browser back/forward i mobilni prikaz bez prelijevanja.
