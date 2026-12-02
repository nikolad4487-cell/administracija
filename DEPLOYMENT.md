> Aktualno 2.12.2026.: produkcija je https://administracija-seven.vercel.app. Native modularna verzija objavljena je s main nakon korisnikove potvrde SQL-a i izričitog zahtjeva za Production build. PR #2 / merge f4c6ae4 imaju uspješan CI/Vercel build; health i prijavljeni read-only smoke prolaze. Aktualni SQL, serverski ključ i preostala source provjera: [NATIVE_MODULES.md](docs/NATIVE_MODULES.md). Stariji fazni zapisi niže opisuju tadašnje stanje.

# Pokretanje i produkcija
Razvoj: Node 24, `npm ci`, `.env.local` iz primjera, `npm run db:migrate`, `npm run dev`.
Produkcija: zasebna baza i sigurno postavljen DATABASE_URL; `APP_ENV=production`; `npm ci`, `npm run db:migrate`, `npm run build`, `npm start`. Produkcijske tajne ne kopirati u checkout. APP_ENV opisuje okruženje; NODE_ENV postavlja Next.js.

Vercel je mogući budući web hosting, nije aktiviran. Samostalni Node hosting je alternativa. Supabase projekt nije kreiran; lokalni PostgreSQL validira infrastrukturu faze 1. Auth i Storage tek slijede. Besplatni Supabase ima ograničenja kvote, mirovanja i dostupnosti backupa; prije produkcije provjeriti aktualne uvjete. Vercel besplatni plan ima ograničenja komercijalne uporabe i funkcija; provjeriti pravo uporabe. Besplatni paket nije jamstvo produkcijske dostupnosti.

IMAP, zakazano slanje, antivirusna obrada i automatizacija trebaju zaseban worker, npr. self-hosted Node proces. Ne pretpostavljati trajne procese na Vercelu. Troškovi domene, SMTP-a, pohrane i poslužitelja nisu odobreni.

Nijedna produkcija ni DNS nisu promijenjeni. Objava traži testove, sigurnosnu provjeru i korisničko odobrenje. Nova cloud instanca i vraćanje snapshota moraju se posebno provjeriti; živi procesi se ponovno pokreću.

## Faza 2
Prije tenant API uporabe postaviti zaseban razvojni Supabase URL/publishable ključ, PostgreSQL vezu i CENTRAL_APP_HOSTS u sigurne postavke okruženja. Već kreirani Supabase projekt nije automatski dostupan ovom cloud procesu niti je sinkroniziran s Vercelovim varijablama. Provjerena je samo lokalna PostgreSQL instanca. Ne primjenjivati migracije na produkciju prije backupa i pregleda. Operatorski CLI koristi privilegiranu migracijsku vezu; aplikacija treba zaseban ograničeni login član adminpoint_user. Za razvoj Supabasea odabrati odgovarajući pooler/direct connection i TLS; prepare:false podržava transaction pooler.

## Supabase SQL Editor (kada cloud ne može otvoriti PostgreSQL TCP vezu)
`npm run db:export-sql` generira `docs/sql/supabase-setup.sql` iz nepromijenjenih migracija, uključujući iste SHA-256 kontrolne zbrojeve kao CLI migrator. U zasebnom razvojnom Supabase projektu otvoriti SQL Editor → New query, odabrati postgres operatorsku ulogu i pokrenuti cijelu datoteku (ne samo označeni dio). Provjeriti završni popis od tri migracije. Nema tajni u SQL datoteci.

Skripta koristi jednu transakciju i isti advisory lock; postojeće migracije istog checksuma preskače, promijenjene odbija. Zaustavlja se ako pronađe adminpoint shemu bez migracijske evidencije ili nesigurnu postojeću adminpoint_user ulogu. Ne briše tablice drugih aplikacija. Za postojeću instalaciju prethodno napraviti backup. Ne izvršavati kao anon/authenticated uloga niti na projektu druge aplikacije.

Lokalno je provjereno prvo i ponovljeno izvršavanje izvoza na zasebnoj PostgreSQL 17 bazi te tenant sigurnosni suite na tako instaliranoj bazi. Izvršavanje na stvarnom Supabase projektu korisnik tek treba potvrditi; SQL Editor ne mijenja cloud TCP dostupnost. Tri uspješne migracije nisu dokaz dovršene Auth/Storage integracije.


Privatna pohrana faze 2: vidi docs/STORAGE.md. Jedinstvena SQL Editor nadogradnja: docs/sql/supabase-storage-setup.sql (uključuje 0004 i privatne Storage politike). Lokalno testirano; na stvarnom Supabase projektu primjena i end-to-end provjera još nisu potvrđene.

Prijavna stranica je /login na deployment domeni. Supabase URL i publishable ključ moraju biti postavljeni i u Vercelu; cloud varijable nisu automatski prenesene. Vidi docs/LOGIN.md. Objava na Vercelu nije potvrđena samo Git pushom.

## Potvrđena Vercel konfiguracijska prepreka
30.11.2026.: https://administracija-seven.vercel.app/login radi; stvarna prijava vraća 200. Health vraća 503/not_configured za bazu. U Vercel Project → Settings → Environment Variables dodati DATABASE_URL za odgovarajući Production deployment (isti razvojni Supabase projekt koji se sada testira; naziv Vercel okruženja ne pretvara testne podatke u stvarne poslovne podatke). Vrijednost upisati kao osjetljivu varijablu, nikad u repozitorij ili chat. CENTRAL_APP_HOSTS mora sadržavati administracija-seven.vercel.app bez protokola/puta; ako postoji popis, sačuvati ostale odobrene domene. Nakon spremanja napraviti Redeploy. Supabase URL/publishable key za prijavu već rade. Udaljeni PostgreSQL TLS certifikat provjerava se eksplicitno u aplikaciji i CLI-ju; ne koristiti rejectUnauthorized:false za rješavanje pogrešaka.

## Supabase TLS CA
Provjera Vercela nakon dodavanja DATABASE_URL vratila je `tls_verification_failed`. Ne mijenjati lozinku samo zbog te kategorije i ne isključivati TLS provjeru. Supabase službena uputa za verify-full zahtijeva preuzimanje CA certifikata iz Database Settings → SSL Configuration: https://supabase.com/docs/guides/platform/ssl-enforcement .

U Supabase projektu preuzeti **CA certificate** (.crt). U Vercel Environment Variables za taj deployment dodati `DATABASE_SSL_CA` s cijelim PEM sadržajem, uključujući BEGIN/END CERTIFICATE. Stvarni novi redovi i literalni \n su podržani. To je javni CA certifikat, ne privatni ključ. Nakon spremanja napraviti Redeploy. Aplikacija/migrator/operatorski CLI podržavaju tu varijablu i zadržavaju rejectUnauthorized:true; parser odbija neispravan ili ne-CA certifikat. Bez varijable koriste se sistemski trust roots, koji trenutačno ne potvrđuju taj Supabase lanac.

## Supabase operatorski SET ROLE grant
Ako health radi, a autenticirani projektni API vraća runtime_role_denied, login iz DATABASE_URL nema pravo prebacivanja na adminpoint_user. U razvojnom Supabase SQL Editoru kao postgres (za standardni postgres pooler login) pokrenuti docs/sql/repair-runtime-role.sql. Očekuje se runtime_role_switch_allowed=true. Nije potreban redeploy za promjenu DB granta. Za zaseban runtime login operator treba dodijeliti adminpoint_user tom točnom loginu s SET TRUE i INHERIT FALSE (PG16+); ne dodjeljivati anon/authenticated/service_role korisničkim računima. Ne uključivati SUPERUSER/BYPASSRLS i ne uklanjati SET LOCAL ROLE iz aplikacije.

SQL popravak je operatorska konfiguracija uloge, ne promjena migracija ili reset poslovnih tablica. Primjena u pravom Supabase projektu još čeka korisničku potvrdu. Lokalni test provjerava stvarnu zabranu prije granta i uspjeh nakon granta pod ograničenim session_user kontekstom, uz rollback testnih uloga.


Aktualizacija 30.11.2026.: stvarni objavljeni Next.js test sada prolazi vlastite projektne popise, upload/finalizaciju, identične preuzete bajtove te tenant/modul zabrane. Health je ready/connected; CA i SET ROLE grant su primijenjeni. Povijesni navodi iznad o tim blokadama više nisu aktualni. Detalji i granice su u DEVELOPMENT_PROGRESS.md.


Faza 3: prije objave novog auth/workspace koda pokrenuti docs/sql/supabase-auth-setup.sql u razvojnom SQL Editoru kao postgres. Očekuje se 0005_auth_sessions.sql uz prethodne četiri migracije. Nakon potvrde objaviti kod i testirati na Vercelu. Upute i status: docs/PHASE_3.md.


Aktualni status faze 3: korisnik je primijenio SQL 0005, a objavljeni Vercel auth/session/profile test prošao je uključujući globalnu i lokalnu revokaciju te odbijanje starog cookieja. Desktop/mobile browser provjereni lokalno, bez isključivanja TLS provjere. Faza 3 ostaje u izradi; točan preostali opseg: docs/PHASE_3.md. Ranije upute o čekanju migracije/objave više nisu aktualne.


## MFA/Storage nadogradnja — 1.12.2026. (objavljena)
Prije objave MFA koda pokrenuti ažurirani docs/sql/supabase-storage-setup.sql u istom razvojnom Supabase SQL Editoru kao postgres. Zatim docs/sql/verify-supabase-storage.sql: svi stupci true, posebno mfa_and_session_guards_present. Ovo je nova nadogradnja Storage funkcije, povrh već primijenjene 0005; stare Storage politike bez nove funkcije ne štite izravni pristup od AAL1/opozvanih sesija. Korisnik je potvrdio novu primjenu i provjeru; fee9271 objavljen je na main/Vercelu. Stvarni Storage i auth regresijski testovi prošli su, uključujući izravnu zabranu Storage pristupa opozvanim app JWT-om.

AUTH_RECOVERY_ENABLED je obična konfiguracija (zadano false), ne tajna. Ne uključivati dok Supabase Auth Site URL, redirect https://administracija-seven.vercel.app/auth/callback i dostava e-pošte nisu provjereni. Cloud/Vercel postavke su odvojene. Pozitivan recovery tok još nije testiran. Upute i ograničenja: docs/PHASE_3.md.


## Registar modula — SQL prije nove objave
U istom razvojnom Supabase SQL Editoru kao postgres pokrenuti cijeli docs/sql/supabase-modules-setup.sql i zatim docs/sql/verify-supabase-modules.sql (svi stupci true). Nova 0006 ovisi o postojećih pet migracija; postojeći checksumovi se provjeravaju, podatci se ne resetiraju. Migracija ne dodjeljuje project.manage postojećim testnim korisnicima: registar mogu pregledavati, a promjene zahtijevaju kontrolirano administratorsko članstvo. Nakon potvrde objaviti i provjeriti cookie upload/download na Vercelu. FormaPoint Vercel/baza nemaju migracija ili promjena ovim korakom.


1.12.2026.: korisnik je potvrdio 0006/verifikaciju; registar i osnovni dokumentni UI objavljeni su na main/Vercelu. Stvarni cookie upload/list/search/download i sigurnosne zabrane prošli su. Detalji i ponovljiva provjera: docs/PHASE_4.md / test:modules:live.


## FormaPoint povezivanje — adapter objavljen, source prijava preostaje
U AdmiNova SQL Editoru kao postgres pokrenuti cijeli docs/sql/supabase-formapoint-setup.sql i verify-supabase-formapoint.sql (svi stupci true). Potreban je već kreiran/potvrđen AdmiNova Auth račun admin@formapoint.online. Nikad ne primjenjivati taj SQL u FormaPoint bazi. Potom objaviti AdmiNova kod, prijaviti se odabranim lokalnim računom i kroz novi projekt FormaPoint unijeti postojeći source administratorski račun. Lozinke se ne šalju u chat. Detalji: FORMAPOINT_INTEGRATION.md. Agentov cloud treba izlaznu domenu heseilggogbtmqeuwlku.supabase.co; trenutačno CONNECT 403, dopuna je spremljena u mrežni nacrt. Vercel i Cloud imaju odvojene mrežne postavke.


1.12.2026.: c762765 objavljen je nakon korisničke potvrde račun/SQL uputa. Nova ruta i zaštite provjereni su na Vercelu, health ready. Vlasnik dovršava stvarnu source prijavu kroz projekt FormaPoint; stvarni source dohvat još nije potvrđen.
