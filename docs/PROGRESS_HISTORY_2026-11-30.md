# Povijesna evidencija — prethodna stanja

Ovaj arhiv sadrži ranije rezultate i prepreke. Aktualni status je u DEVELOPMENT_PROGRESS.md.

# Napredak razvoja

Ažurirano: 30.11.2026. Potpuni zahtjevi: docs/REQUIREMENTS.md.

## Aktualni rezultat — stvarni Supabase Storage prošao
Dana 30.11.2026. live test uspješno je završio: dvije stvarne korisničke prijave i očekivani UID-ovi, prijenos A i identični preuzeti bajtovi, odbijanje B→A, odbijanje uploada B uz isključeni modul, odbijanje javnog URL-a i istek kratke potpisane poveznice. Sintetički objekt A ostaje privatno pohranjen, pripadajući fixture metadata je namjerno pending. Nije izvršavan test podataka drugih aplikacija.

Preostaje objavljeni Next.js projektni/datotečni API preko njegove PostgreSQL veze. Korisnik je dostavio https://administracija-seven.vercel.app/; cloud proxy odbija CONNECT s HTTP 403 jer ta domena nije na trenutačnom popisu dopuštenih. Spremljen je mrežni draft s dodanom tom točnom domenom, uz očuvane Supabase domene. Primjena/promocija drafta nije potvrđena. Live skripta proširena je opcijskim APP_TEST_URL za taj korak; novi Next.js dio nije izvršen niti proglašen uspješnim. Faza 2 i dalje je u izradi. Stariji zapisi o invalid_credentials i neprimijenjenom SQL-u ispod opisuju prethodno stanje.


| Faza | Opis | Status |
|---|---|---|
| 1 | Kreiranje novog projekta | testirano (temelji) |
| 2 | Centralizirana arhitektura i baza podataka | u izradi |
| 3 | Autentifikacija i korisničko sučelje | u izradi — samo prijava, po naknadnom zahtjevu |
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
- Dokumentna pohrana: implementirani privatni bucket/politike, API upload i potpisivanje preuzimanja; lokalni testovi prošli. Stvarni Supabase Storage end-to-end test još nije izvršen.
- Kontrolirani projekt bootstrap CLI: implementirano i izvršeno na sintetičkoj testnoj bazi; domain add/status/deactivate također izvršeni; nije javna registracija ni platform superadmin.
- Supabase konfiguracija je dodana; HTTPS Auth settings vraća 200. To ne potvrđuje prijavu korisnika. Izravni PostgreSQL TCP pristup iz clouda nije dostupan. CENTRAL_APP_HOSTS i dvije stvarne testne sesije trebaju provjeru prije pozitivnog end-to-end testa.
- Korisnik je potvrdio SQL Editor primjenu migracija 0001–0003. Korisnik je također potvrdio primjenu 0004/Storage SQL nadogradnje; neovisna provjera konfiguracije i stvarni upload/download ostaju otvoreni. Produkcijska objava ove promjene nije izvršena.

Faza 2 nije završena. Ne prelaziti u fazu 3 dok ne budu dovršeni privatna pohrana i preostale odgovarajuće provjere. Faze 3–12 i njihovi poslovni moduli nisu započeti. FormaPoint i SkoleHR nisu dirani.

## Priprema za Supabase SQL Editor
Dodan i lokalno testiran izvoz `docs/sql/supabase-setup.sql` i generator `npm run db:export-sql`. Prvo i ponovljeno izvršavanje na zasebnoj PostgreSQL bazi prošli su; tenant testovi izvršeni na instalaciji nastaloj iz te datoteke. Stvarno Supabase izvršavanje nije potvrđeno. HTTPS Auth settings provjera prethodno je vratila 200; izravni PostgreSQL TCP pristup cloud okruženja ostaje nedostupan. Time faza 2 nije završena.

## Nastavak privatne pohrane
Dodani su migracija 0004, Supabase-only privatni bucket/politike i jedinstvena SQL Editor nadogradnja. Upload: raw body do 2 MiB, provjera tipa/nastavka/potpisa, RLS i host provjera, pending/available stanje bez lažnog uspjeha pri timeoutu. Download: korisnički token, RLS, dostupni dokument, potpisana poveznica 60 s. Nema service-role ključa.

Lokalno: 10 jediničnih testova; 16 tenant provjera + roditeljski test; 9 Storage SQL/RLS contract provjera + roditeljski test; build/typecheck. Contract fixture nije stvarni Supabase servis. Prvo izvršiti docs/sql/supabase-storage-setup.sql u razvojnom SQL Editoru, zatim stvarni test s dvije korisničke sesije. Pending cleanup, antivirus i proširene vrste datoteka nisu implementirani. Faza 2 ostaje u izradi.

## Korisnička potvrda Storage nadogradnje
Korisnik je potvrdio izvršavanje SQL nadogradnje. Auth settings ponovljeno vraća HTTP 200. Storage bucket endpoint s publishable ključem vraća 400, što ne dokazuje ni postojanje ni nepostojanje privatnog spremnika. Dodana je read-only provjera docs/sql/verify-supabase-storage.sql; njen rezultat tek treba dobiti iz stvarnog SQL Editora. Dvije testne korisničke sesije nisu dostupne u cloud procesu. Faza 2 ostaje u izradi.

## Testni korisnici i priprema stvarnog Storage testa — 30.11.2026.
Korisnik je potvrdio svih osam true rezultata read-only SQL provjere. Dostavio je dva User UID-a. Pripremljena je zasebna transakcijska SQL fixture skripta koja provjerava potvrđene Auth račune i stvara dvije označene testne organizacije, projekte i ograničena članstva (A documents enabled, B disabled). Ponovljivost provjerena je lokalno; Storage SQL contract suite sada ima 11 provjera + roditeljski test (12/12 prošlo). Dodana je live Storage skripta; nije izvršena jer sigurne varijable za prijavu testnih računa još nisu postavljene. SQL pripremu korisnik tek treba primijeniti. Faza 2 nije završena i faza 3 nije započeta.

## Aktualni nastavak — 30.11.2026.
Ponovna stvarna provjera oba testna računa vraća HTTP 400 / invalid_credentials. Korisnik je odgodio ispravak i izričito zatražio pristup stranici za prijavu. Zbog tog naknadnog zahtjeva implementirana je ograničena prijava iz faze 3 prije zatvaranja provjera faze 2. To nije odobrenje za proglašavanje faza završenima.

Faza 2: zajednički poslužiteljski projektni/domain scope za popis i datoteke; 6 domena/RLS regresijskih provjera + roditeljski test prošli. Deaktivacija rotira TXT token i zaustavlja zakašnjelu aktivaciju starim tokenom; stvarni CLI add/deactivate provjeren na lokalnoj sintetičkoj bazi. Ponovno prošli tenant suite 17/17, Storage contract 12/12, jedinični testovi, build i TypeScript. Live Storage ostaje neizvršen zbog pogrešnih pristupnih podataka.

Prijava: /login, JSON password endpoint prema Supabaseu, origin/CSRF provjera, ograničen stream do 4096 bajtova, host-only HttpOnly sesijski cookie (Secure/__Host- u produkciji), zaštićena potvrda /workspace i lokalna odjava. Ne postoje demo prijava ni zaobilaženje ovlasti. Nema refresh sesija, globalne odjave, recovery/MFA/registracije ili poslovne nadzorne ploče. Vidi docs/LOGIN.md.

Prijava — završna lokalna provjera ovog nastavka: 12 jediničnih testova prošlo; build i TypeScript prošli. Produkcijski HTTP smoke potvrdio /login 200, anonimni /workspace redirect na /login, odbijanje stranog Origina, odbijanje neispravnog/prevelikog zahtjeva i lokalnu odjavu s HttpOnly/SameSite kolačićem. Pozitivan Supabase login i stvarni Storage i dalje nisu prošli: testni računi vraćaju invalid_credentials, a korisnik je odgodio njihov ispravak.

## Novi testni računi — uspješna stvarna prijava, 30.11.2026.
Oba nova računa uspješno su prijavljena na stvarni Supabase Auth. Dobiveni novi UID-ovi ažurirani su u testnom manifestu i SQL pripremi. Provjerena je i prijava obaju korisnika kroz lokalni Next.js /api/auth/login, HttpOnly/Secure cookie i zaštićena potvrda /workspace koja ponovno verificira token na Supabaseu. To je pozitivna autentifikacijska provjera, ne dokaz pristupa poslovnim podacima ili produkcijskog Vercel deploymenta.

Za nove korisnike pripremljeni su zasebni fixture identifikatori v2; stari testni projekti, članstva i Auth računi nisu mijenjani. Lokalni Storage contract suite, uključujući ponovljivost nove SQL pripreme: 12/12 prošlo. Stvarni Storage test autentificirao je oba nova UID-a, ali nije prošao korak prijenosa/preuzimanja A. Ažurirani docs/sql/prepare-storage-live-test.sql još treba izvršiti u razvojnom Supabase projektu. Faza 2 ostaje otvorena dok stvarni Storage i preostali projektni API testovi ne prođu.

## Naziv projekta — 30.11.2026.
Prema izričitoj korisničkoj uputi aktualni naziv aplikacije je AdmiNova, bez dodatka 360. Sučelje, metapodaci, paket i dokumentacija ažurirani su. Povijesne migracije, Storage putanje i sadržaj sintetičkih testnih datoteka ostaju kompatibilni s postojećom instalacijom. Statusi faza time nisu promijenjeni.

## Vercel pristup potvrđen — 30.11.2026.
Nakon mrežne promjene /login vraća 200 i stvarni Vercel /api/auth/login prihvaća testnog korisnika (200). Supabase Storage test ponovno prolazi cijeli tijek. Vercel /api/v1/health vraća 503 sa status/database=not_configured: DATABASE_URL nije konfiguriran u deploymentu. Time je test Next.js projektnog API-ja zaustavljen prije provjere poslovnih upita. Vercel API token/alati nisu dostupni za samostalnu izmjenu postavki. Korisnik treba u Vercelu sigurno postaviti DATABASE_URL i osigurati da CENTRAL_APP_HOSTS uključuje administracija-seven.vercel.app, zatim ponovno objaviti. Postojeće Supabase URL/key postavke za prijavu rade; nema potrebe mijenjati ih.

Dodan je zajednički TLS odabir za udaljene PostgreSQL veze aplikacije i operatorskih naredbi: certifikati se provjeravaju, URI sslmode ne isključuje eksplicitnu provjeru. Samo lokalni loopback testni server dopušta razvoj bez TLS certifikata. Build/TypeScript i sigurnosne provjere konfiguracije prolaze. Faza 2 i dalje nije zatvorena dok objavljeni poslovni API ne prođe testove.

## Dijagnostika nakon Vercel DATABASE_URL promjene — 30.11.2026.
Health sada prepoznaje DB konfiguraciju, ali vraća unavailable. Dodane su fiksne neosjetljive kategorije neuspjeha; nova Vercel objava potvrdila je tls_verification_failed. To se događa prije provjere DB lozinke. Supabase službena SSL dokumentacija navodi projektni CA certifikat kao preduvjet verify-full. Dodana je podrška DATABASE_SSL_CA (PEM / literalni \n) uz X509 CA validaciju i obaveznu TLS provjeru. Korisnik mora preuzeti projektni javni CA certifikat iz Supabase Database Settings/SSL, spremiti ga na Vercelu i ponovno objaviti. Nije zaobiđena TLS provjera. Stvarni Storage/Auth i dalje prolaze; objavljeni PostgreSQL poslovni API još nije spreman i faza 2 ostaje otvorena.

## TLS veza uspješna; potvrđen nedostajući SET ROLE grant — 30.11.2026.
Nakon korisničke CA konfiguracije Vercel health vraća 200/ready/connected. Stvarni Auth/Storage test ponovno prolazi. Projektni API vraća runtime_role_denied, što je izdvojeno hvatanjem PostgreSQL 42501 konkretno pri SET LOCAL ROLE adminpoint_user, prije poslovnog upita. HTTP authority se sada dosljedno prepoznaje i iza deployment adaptera, uz ignoriranje X-Forwarded-Host; regresijski testovi prolaze.

Pripremljen docs/sql/repair-runtime-role.sql za operatorski SQL Editor: PostgreSQL 16+ eksplicitno dopušta SET i isključuje implicitno INHERIT za adminpoint_user članstvo operatorskog login računa. Nema novih lozinki, RLS disablea, SUPERUSER/BYPASSRLS ovlasti, grantova za anon/authenticated niti izmjena poslovnih podataka. Stvarni lokalni PG17 test simulira ograničenu session authorization, potvrđuje početnu zabranu, ponovljivu primjenu popravka i uspješni SET ROLE bez superuser/bypassrls. Domain/role suite: 9/9 prošlo. Korisnik tek treba primijeniti popravak u razvojnom Supabase SQL Editoru kao postgres (isti login koji koristi Vercel DATABASE_URL). Ako se koristi zaseban runtime login, grant mora ciljati taj login umjesto operatora. Faza 2 ostaje otvorena.
