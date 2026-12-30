# Napredak razvoja — AdmiNova

Ažurirano: 1.12.2026. Potpuni zahtjevi: docs/REQUIREMENTS.md. Povijesni zapisi: docs/PROGRESS_HISTORY_2026-11-30.md.

| Faza | Opis | Status |
|---|---|---|
| 1 | Kreiranje novog projekta | testirano |
| 2 | Centralizirana arhitektura i baza podataka | implementirano i testirano — infrastrukturni opseg |
| 3 | Autentifikacija i korisničko sučelje | u izradi — sesije, profil i radni prostor objavljeni i testirani |
| 4 | Superadministracija i modularni sustav | u izradi na korisnikov zahtjev — registar modula i osnovni Dokumenti objavljeni i testirani |
| 5 | CRM i poslovna administracija | u izradi — izvorne evidencije i postupci cjeline A, puni opseg ostaje otvoren |
| 6 | ERP, financije i poslovanje | u izradi — izvorne evidencije i postupci cjeline A, puni opseg ostaje otvoren |
| 7 | Zaposlenici, organizacija i projekti | u izradi — izvorne evidencije i postupci cjeline A, puni opseg ostaje otvoren |
| 8 | Korisnička podrška i portali | u izradi — izvorne evidencije i postupci cjeline A, puni opseg ostaje otvoren |
| 9 | Automatizacija, izvještaji i napredne funkcionalnosti | u izradi — izvorne evidencije i postupci cjeline A, puni opseg ostaje otvoren |
| 10 | Sigurnost, lokalizacija i testiranje | nije započeto |
| 11 | Integracija FormaPointa | puna administracija objavljena; SQL potvrđen od korisnika, čeka pozitivan source pristup |
| 12 | Završno testiranje i povezivanje domena | nije započeto |

## Faza 1
Next.js/React/TypeScript, Tailwind/Lucide, konfiguracija, health API, transakcijske/checksum migracije, redigirani logovi, sigurnosna zaglavlja, CI i razvojna dokumentacija implementirani su i lokalno provjereni. GitHub/Vercel aplikacija postoji. CI konfiguracija postoji; rezultat GitHub Actions nije neovisno provjeren. Obnova nove cloud instance nije testirana.

## Faza 2 — implementacija
- Organizacije i projekti, standalone/adapter način, valuta/jezik/vremenska zona, branding i logo metapodaci: implementirano; stvarna poslovna polja modula dolaze u svojim fazama.
- Profili, članstva, projektne uloge i dozvole: implementirano; kontrolirani operatorski bootstrap nije javna registracija/superadministracija.
- Module/aktivacije, postavke, integracijski metapodaci, obavijesti, audit, sigurnosni događaji i definicije automatizacija: temeljne tablice implementirane; nema tvrdnje da integracije/automatizacije rade.
- Složeni FK-ovi i RLS: sprječavaju miješanje tenant/project/role identiteta. Blokada korisnika, opoziv članstva i neaktivan projekt ukidaju pristup. Poslužitelj nikada ne uzima user_id iz tijela zahtjeva.
- Domene: operatorsko dodavanje/status/aktivacija/deaktivacija; TXT vlasništvo, rotacija tokena i zaštita od zakašnjele aktivacije. Host kontekst je zajednički za projekte i datoteke; X-Forwarded-Host ne bira tenant.
- Prijavna personalizacija: verificirana aktivna domena dobiva vlastiti naziv, opis i sigurnu hex boju iz login_branding; nepoznata/inaktivna domena ne otkriva projektne podatke. Poslovni pristup i dalje traži članstvo/RLS. Učitavanje prije prijave namjerno čita samo javni branding kroz serversku vezu; ne vraća UID-ove ili poslovne zapise. Logo je zasad metapodatak, ne javni upload renderer.
- Privatni Storage i dokumenti: korisnički JWT, provjera projekta/domene i ovlasti/modula, stream do 2 MiB, vrste TXT/CSV/PDF/PNG/JPEG, pending/available, nepromjenjiv identitet, potpisana poveznica 60 s, zabrana javnog čitanja/overwritea/korisničkog brisanja.
- TLS: udaljeni PostgreSQL provjerava identitet poslužitelja; Supabase javni CA je u Vercel DATABASE_SSL_CA. SET ROLE pristup popravljen operatorskim SQL-om, bez SUPERUSER/BYPASSRLS za adminpoint_user i bez implicitnog nasljeđivanja u PG16+.

## Stvarni rezultat na https://administracija-seven.vercel.app
Završni `APP_TEST_URL=https://administracija-seven.vercel.app NODE_USE_ENV_PROXY=1 npm run test:storage:live` prošao je cijeli tijek nakon korisničke primjene granta:
- Oba stvarna Supabase korisnika prijavljena; UID-ovi odgovaraju manifestu.
- Svaki vidi vlastiti projekt, drugi projekt nije vidljiv.
- Izravni Storage upload/preuzimanje vraća identične sintetičke bajtove.
- Izravni B→A, upload B uz isključeni modul i javni URL odbijeni; istek kratkog potpisa potvrđen.
- Next.js upload vraća 201 i finalizira dokument; njegov potpisani download vraća identične bajtove.
- Next.js B→A download i upload uz isključeni modul odbijeni.
- Health je 200/ready/connected. Raniji invalid_credentials, proxy 403, not_configured, CA i runtime grant problemi su otklonjeni.

## Granice i sljedeći rad
Nisu korišteni stvarni poslovni podaci, poruke, plaćanja ili baze drugih aplikacija. Sintetički objekt za izravni Storage test namjerno je zadržan s pending metapodacima; jedan Next.js sintetički dokument ostaje available za operatorsko čišćenje. Ne brisati Storage metapodatke direktnim SQL-om.

Stvarni DNS/TLS onboarding nove prilagođene domene nije izvršen niti su DNS zapisi mijenjani. Host/RLS i javni branding provjereni su lokalnim PostgreSQL testovima; središnja Vercel domena provjerena je uživo. Nije izvršena potpuna sigurnosna/propisna revizija, malware scanner, distribuirani rate limiting, backup/restore ili provjera svih poslovnih modula (kasnije faze). Aktualni status autentifikacije i radnog prostora nalazi se u odjeljcima faze 3 niže; faza 3 nije završena. FormaPoint i SkoleHR nisu dirani.

## Faza 3 — novi nastavak
Pripremljeni su refresh cookie/token rotacija, app registar sesija, lokalni/globalni opoziv, provjera profila/blokade, self-profile upis, auth događaji i endpoint/form promjene lozinke s reautentifikacijom. MFA ne može biti zaobiđen AAL1 tokenom kada postoji verificiran faktor; potpuni MFA UI još nedostaje. Novi /workspace prikazuje stvarne projekte, organizacije, module, vlastite obavijesti i aktivnost prijava, profil te svijetlu/tamnu/sistemsku temu.

Lokalne provjere prošle su: 21 unit, 25 DB rezultata, 10 domain/role, 12 Storage contract, build/TypeScript. Test lokalne aplikacije i baze s pravim Supabase Auth računima potvrdio je login/refresh/profile save-restore/global A revoke/stari cookie i refresh denial/B isolation/local B logout. Nisu slane poruke niti mijenjane lozinke. Detalji, granice i otvorene funkcionalnosti: docs/PHASE_3.md.

Nova migracija 0005 i docs/sql/supabase-auth-setup.sql su pripremljeni i ponovljivo testirani lokalno. Prije objave novog koda potrebno ih je primijeniti u razvojnom Supabase projektu. Nova faza 3 nije objavljena niti potvrđena na Vercelu. Faza 3 ostaje u izradi, sljedeće faze nisu započete.

## Potvrđena SQL 0005 i objava prvog dijela faze 3
Korisnik je potvrdio primjenu; commit 52ade46 prenesen je na main. Nova Vercel aplikacija prošla je `test:auth:live` s obaju stvarnih testnih korisnika, spremanjem/vraćanjem profila, refreshom, globalnim opozivom A, odbijanjem starih access/refresh tokena, neovisnošću B i lokalnom odjavom B. Nisu mijenjane lozinke ili slane poruke.

U Chromiumu lokalno provjereni desktop i mobilni izgled, profil, obavijesti, teme i odjava. Ispravljeno horizontalno prelijevanje mobilnog selecta i dodani pristupačni nazivi navigacije. Preglednik nije korišten za zaobilaženje certifikata cloud proxyja. Preostali opseg faze 3 je i dalje otvoren, vidi docs/PHASE_3.md; nema tvrdnje da MFA/recovery/pozivnice ili napredni prikazi već rade.


## Nastavak faze 3 — 1.12.2026.
Implementiran i stvarnim Supabase računom B testiran TOTP: QR/ručni unos, potvrda, dodatni korak prijave, pogrešan kod i uklanjanje faktora. Testni autentifikator uklonjen. Pripremljen PKCE e-mail oporavak s posebnim recovery cookiejem i MFA provjerom; zadano isključen, dostava/callback/reset nisu end-to-end potvrđeni i poruke nisu slane.

Storage helper pooštren za MFA/cutoff/opozvane sesije. Prošlo je 25 unit, 25 DB, 10 domain/role i 16 Storage rezultata, build/TypeScript te negativne HTTP provjere novih auth ruta. Korisnik je potvrdio novu primjenu docs/sql/supabase-storage-setup.sql i verifikaciju u stvarnom Supabase projektu; commit fee9271 prenesen je na main, a nove rute dostupne su na Vercelu. Detalji i preostali opseg: docs/PHASE_3.md.

Nakon ovog nastavka ponovno prošla auth/session/profile regresija s pravim Supabase računima na lokalnoj aplikaciji/bazi. Mobilni Chromium prikazuje stvarni QR, bez prelijevanja; testni faktor uklonjen, sesija odjavljena.


## MFA nastavak objavljen i potvrđen — 1.12.2026.
GitHub main i Vercel imaju novi MFA kod (fee9271). Stvarni Vercel/Supabase testovi prošli su Storage upload/download i izolaciju, auth/profile/refresh/local-global logout te puni TOTP tijek sa sintetičkim A. Izravni Storage nakon verificiranog faktora odbija AAL1, dopušta AAL2 i nakon opoziva odbija stari app JWT. Testni autentifikator uklonjen; poruke nisu slane, lozinke nisu mijenjane. Dodane su ponovljive opt-in Storage provjere u auth/MFA skripte. E-mail recovery na Vercelu ostaje isključen i faza 3 nije završena. Detalji: docs/PHASE_3.md.


## Ispravak otvaranja projekta — 1.12.2026.
Prijavljeni klik na Storage TEST A reproduciran: autorizirani zahtjev je vraćao 200, ali je kartica samo odabirala projekt i ponovno prikazivala isti popis. Kartice sada otvaraju zaseban pregled projekta s pravim nazivom, organizacijom, opisom, postavkama i aktiviranim modulima. Dodani povratak na popis, projektna navigacija i stvarne obavijesti; selector može otvoriti i jedini/default projekt. Nisu dodijeljene nove ovlasti niti prikazani nedovršeni poslovni moduli kao funkcionalna administracija. Build/TypeScript i desktop/mobile Chromium provjera prošli su, uključujući otvaranje, povratak i browser back/forward. Prije izmjene potvrđeno je da A/B vide vlastiti projekt (200), a tuđi je 404.


## Moduli i inventar FormaPointa — 1.12.2026.
Na nov zahtjev korisnika priprema modula počinje prije dovršetka preostalog dijela faze 3; ona se ne smatra završenom. Dodana migracija 0006 i katalog 37 modula s realnim statusima, kontrolirana projektna aktivacija, ovisnosti i audit te UI modula. Dostupni su osnovni Dokumenti; ostali moduli nisu predstavljeni kao implementirani. Dodani su dokumentni popis/pretraživanje/cursor i obrazac prijenosa/preuzimanja uz HttpOnly cookie i Origin provjeru. Potrebna je primjena SQL-a prije nove objave; detalji: docs/PHASE_4.md.

Pronađen i read-only pregledan nikolad4487-cell/formapoint na 252917dadc3cd572aa2d1ae794aa0c1950e014d6. Potpuna mapa pronađenih administratorskih ruta i bitnih tokova: FORMAPOINT_INTEGRATION.md / docs/formapoint-feature-map.json. Veza s dostavljenim Vercel deploymentom nije neovisno potvrđena. Izvorni FormaPoint checkout nije izmijenjen, njegove skripte/baza/naplata/e-pošta nisu pokretani; adapter nije povezan. SkoleHR nije diran.

Testovi nastavka prošli: 32 DB, 16 Storage, 10 domain/role, 25 unit, build/TypeScript i ponovljena SQL instalacija/verifikacija. Lokalni browser potvrdio je registar, stvarnu aktivaciju/isključivanje, dokumentni UI, isključeni URL/API, CSRF/invalid Bearer zabrane i mobilni prikaz. Modul vraćen na prethodno stanje, sesije odjavljene; datoteke nisu slane. Prethodna workspace browser regresija prošla. Pozitivni browser upload/download na objavljenom sustavu čeka SQL i objavu.


## Registar i Dokumenti objavljeni — 1.12.2026.
Korisnik je potvrdio SQL 0006/verifikaciju. Commit 63225bf prenesen je na GitHub main i nova verzija provjerena je na https://administracija-seven.vercel.app. Health je ready/connected. Registar vraća najmanje 37 modula s dokumentima available i FormaPoint adapterom planned; projektne i administratorske zabrane rade. Cookie tijek prošao je stvarni upload/finalizaciju, popis/pretraživanje i preuzimanje identičnih sintetičkih bajtova s izvornim nazivom datoteke. Prošli su cross-origin, nevaljani Bearer uz valjani cookie, tuđi i isključeni dokumentni API/URL. Pozitivni cookie prijenos više nije neprovjeren. Ponovljiva opt-in provjera: npm run test:modules:live, uz MODULE_TEST_URL i ALLOW_TEST_DOCUMENT_UPLOAD=1; koristi samo postojeće sintetičke račune, stvara jedan privatni testni dokument za operatorsko čišćenje. FormaPoint ostaje nepovezan; ostali poslovni moduli i ostatak faza 3/4 nisu proglašeni gotovim.

Na istoj novoj Vercel verziji prošao je i APP_TEST_URL test:storage:live: izravni Supabase Storage i postojeći Bearer klijenti, tenant/modul/anon zabrane, istek potpisa te Next.js upload/finalizacija/preuzimanje. Time je potvrđena kompatibilnost ranijeg API-ja nakon dodavanja cookie podrške. Cookie i Bearer smoke testovi zajedno su dodali dva privatna sintetička available dokumenta za naknadno operatorsko čišćenje.


## Izričit zahtjev povezivanja FormaPointa — 1.12.2026.
Korisnik je zatražio povezivanje i odabrao admin@formapoint.online kao lokalnog vlasnika novog FormaPoint projekta. Pripremljen je read-only adapter s odvojenom source Auth prijavom i ADMIN provjerom, pinned originom/javnim ključem, whitelist projekcijama 15 područja, osobnim HttpOnly cookiejem i hash-only registrijem vezanim na lokalni user/project/session_id. Dodana migracija 0007, atomic SQL bootstrap novog projekta/uloge za postojeći potvrđeni AdmiNova račun i read-only verifikacija. Source poslovni podatci se ne mijenjaju niti kopiraju u AdmiNova bazu.

Stvarno povezivanje još nije potvrđeno: nakon početne SQL provjere bez potvrđenog vlasnika korisnik je potvrdio izvršenje uputa za račun/SQL, a kod je objavljen. Source host je iz clouda i dalje blokiran CONNECT 403, a source administratorska prijava nije obavljena. Mrežna dopuna source hosta spremljena je kao nacrt, ne kao primijenjena promjena. Ne tvrdi se da su ostale faze/moduli gotovi. Upute i ograničenja: FORMAPOINT_INTEGRATION.md.

Provjere pripreme: 30 unit rezultata, prethodne 32 DB provjere i 11 FormaPoint DB rezultata (uključujući bootstrap/verifikaciju), 16 Storage contract i 10 domain/role rezultata prošli; build i TypeScript prošli. Lokalni Chromium s pravim AdmiNova Auth računom potvrdio je login obrazac, zaseban projekt, cookie/CSRF/invalid Bearer zaštitu, odbijanje čitanja bez source sesije, isključeni modul/URL i mobilni izgled bez prelijevanja. Sintetički lokalni projekt uklonjen. Source HTTP provjere koriste mock transport i ne potvrđuju live source podatke. Posljednji cloud status potvrđuje enforced allowlist bez source hosta; nacrt je spremljen, nije primijenjen.


## Objavljen FormaPoint adapter — 1.12.2026.
Nakon korisničke potvrde c762765 prenesen je na GitHub main i nova ruta potvrđena je na Vercelu. Objavljena ruta odbija neautenticirani pristup (401), cross-origin POST (403) i neispravan projektni ID (400); health je 200/ready/connected. To ne potvrđuje source podatke ili vlasnikovu prijavu. admin@formapoint.online nije dostupan kroz sintetičke testne vjerodajnice, pa vlasnik treba u AdmiNovi otvoriti svoj novi FormaPoint projekt i osobno završiti odvojenu FormaPoint administratorsku prijavu. Lozinka nije tražena u chatu, novi korisnik nije promoviran preko testnog računa. Cloud allowlist još ne uključuje source host; to nije dokaz Vercel mrežne blokade.

Na novom Vercelu provjeren je i postojeći sintetički račun A: vlastiti projekt otvara 200, zasebni vlasnikov FormaPoint API vraća 404. Testna sesija uspješno je lokalno odjavljena. Nisu korišteni source administratorski podatci niti čitani njegovi poslovni zapisi.


## Potpuna FormaPoint administracija — priprema 1.12.2026.
Na novi izričit zahtjev uključene su sve 27 izvorne administratorske rute i obrasci kroz zasebnu integracijsku UI komponentu i kontrolirani BFF. Javna stranica/portal nisu preseljeni; izvorni repo/baza/DNS nisu izmijenjeni. Poslovna pravila i korisnički RLS ostaju u izvorniku; source JWT ostaje HttpOnly. Dodana migracija 0008 za eksplicitni puni pristup i privremeni ograničeni prijenos velikih multipart tijela. Atomski setup i verifikacija nalaze se u docs/sql/supabase-formapoint-administration.sql i verify-formapoint-administration.sql; SQL treba primijeniti u AdmiNova bazi prije nove objave.

Prošli su build/TypeScript, 34 unit, 52 DB, 16 Storage, 10 domain/role i 69 izvornih UI testova. Izvorni SQL poslovni testovi izvršeni su u odvojenom disposable PostgreSQL-u: 462 tvrdnje prošle su, bez pristupa živoj poslovnoj bazi. Stvarno source povezivanje nije potvrđeno: Cloud source hostovi blokirani su CONNECT 403, spremljeni mrežni nacrt nije aktivan, vlasnikovi source kredencijali nisu dostupni. Faza 11 ostaje otvorena; faza 3 nastavlja se nakon korisnikove potvrde povezivanja. Detalji, granice i rollback: docs/FORMAPOINT_ADMINISTRATION.md.

Chromium provjera s jasno sintetičkim gatewayem prošla je sve 27 izvorne admin rute, novi prazan obrazac usluge i spremanje 12,34 EUR kao 1234 centa, stvarni obrazac kategorije, 5 MiB multipart dijeljenje i mobilni prikaz. Nema source tokena u lokalnoj pohrani ni Authorization markera u zahtjevima prema BFF-u. Ova provjera nije produkcijski source E2E.


## Ispravak Vercel builda — 2.12.2026.
Vercel preview grane feat/formapoint-administration na 2027f85 nije instalirao devDependencies u ugniježđenoj FormaPoint komponenti, pa TypeScript nije pronašao vite/client. Build skripta sada koristi npm ci --include=dev za tu komponentu. Cijeli build Vite + Next.js prošao je lokalno uz NODE_ENV=production i npm_config_omit=dev. Time je provjeren izostavljeni produkcijski način instalacije; novi Vercel rezultat još čeka objavu. Ovaj ispravak ne mijenja bazu ni potrebu za migracijom 0008 prije pune produkcijske administracije.


Vercel je potvrdio uspješan preview build commita de29806. GitHub CI prošao je DB/domain/Storage/unit/native UI testove, build i typecheck, ali pao na HTTP smoke koraku. Lokalno reproducirano: stari smoke zahtjev za cookie dokumentnu mutaciju nije slao Origin pa ga je novija CSRF zaštita ispravno odbijala s 403 prije provjere prijave. Smoke sada šalje isti Origin za provjeru 401 i odvojeno zahtijeva 403 za strani Origin. Uz to, očito neispravan Bearer koji nije trodijelni JWT odbija se prije mrežnog Auth poziva; oblik nije dokaz autentikacije, Supabase i dalje verificira svaki prihvaćen kandidat. Lokalni build, 34 unit i cijeli HTTP smoke prošli su nakon ispravka. Produkcijska aktivacija pune administracije i source E2E i dalje nisu potvrđeni.


## Puna administracija objavljena — 2.12.2026.
Korisnik je potvrdio izvršenje SQL 0008/bundlea i verifikacije (svi true). PR #1 već je spojen na main, merge commit 889b255 uključuje fce6eb4; Vercel i GitHub CI za tu verziju imaju success. Stvarna glavna aplikacija vraća health 200/ready, login 200 i administratorski build /formapoint-ui/index.html 200 uz SAMEORIGIN. Neprijavljeni projektni FormaPoint status i bridge/session vraćaju 401, strani Origin za bridge mutaciju vraća 403. To potvrđuje objavu i negativne zaštite, ne pozitivan vlasnikov source login ili poslovne operacije. Korisnik treba otvoriti postojeći projektni prikaz i povezati postojeći FormaPoint ADMIN račun; izvorna lozinka nije tražena u chatu. Preostala source provjera ostaje uvjet završetka integracije.


## Novi prioritet i izvorni moduli — 2.12.2026. (radna grana)
Korisnik je pojasnio da nije tražio ugrađivanje FormaPoint prikaza, nego izvorne AdmiNova module za svaku organizaciju/projekt, uz sve module iz faza 5–9 odmah prije nastavka ostalih faza. ROADMAP.md sada odražava cjeline A–D. Ranija iframe objava ostaje povijesni zapis i ne zadovoljava taj novi kriterij.

U radnoj verziji uklonjen je iframe, vendorizirani FormaPoint UI i zaseban Vite build. Dodani su tipizirani zajednički native obrasci, navigacija, pohrana/RLS/revizije i projektno razdvojeni izvori, temeljne evidencije svih 35 poslovnih modula, stvarni pregled/analitika/audit i upravljanje ulogama. Kritični procesi za knjiženje, skladište, proizvodnju, potvrđivanje ručne uplate i idempotenciju, pakete, rokove/obavijesti i privatnost portala provjereni su stvarnim PostgreSQL-om. To nije tvrdnja da su sve napredne funkcionalnosti REQUIREMENTS završene. Otvoreni opseg naveden je u docs/NATIVE_MODULES.md.

Projektna FormaPoint veza pohranjuje samo AES-GCM ciphertext tokena, vezan uz projekt/remote UID, i obnavlja se serijalizirano. Jednokratno ju postavlja upravitelj; ovlašteni članovi potom koriste samo AdmiNova prijavu i odvojene modularne ovlasti. Izvorni identitet/ADMIN, host/projekt i lokalne revokacije ostaju provjereni. Izvorne mutacije zadržavaju poslovnu logiku izvornika. Stari browser REST/RPC proxy je zatvoren; datotečni gateway ima dodatnu provjeru vlasničkog modula. Native API bira stroge projekcije i ne izlaže nepoznata/worker polja.

Usporedba ugovora koristi stvarnu shemu iz izoliranog izvornog SQL harness-a; izvornih 462 tvrdnje ponovno su prošle. Izvorni repozitorij nije izmijenjen. Native browser test potvrdio je stvarni CRM unos/izmjenu, konflikt revizije, drugu organizaciju, CSRF, sve osnovne dostupne ekrane i mobilnu navigaciju bez iframea. Source Auth i obnova u novim testovima koriste izričito sintetički transport uz pravu lokalnu bazu; nisu stvarna poslovna provjera izvornika.

Prije nove objave treba primijeniti novi atomski docs/sql/supabase-native-modules.sql (migracije 0009–0024), provjeru verify-native-modules.sql i novu serversku tajnu INTEGRATION_ENCRYPTION_KEY. Postojeći cloud nema Vercel API vjerodajnicu; izravna DB veza iz clouda nije dostupna (EAI_AGAIN). To ne dokazuje blokadu Vercela. Main produkcija još nije promijenjena ovim nastavkom i nema tvrdnje da je novi source pristup provjeren.

Završna lokalna provjera cjeline A: 41 unit, 62 PostgreSQL integracijske, 20 domenskih/poslovnih i 16 Storage provjera prošle su; Next.js build, TypeScript i HTTP smoke također. Chromium je provjerio svih 35 native ekrana, pravi CRM create/update, revision 409, tenant 404, CSRF 403, arhiviranje/povrat i mobilnu navigaciju bez iframea. Source-linked skladište i proizvodnja dodatno su provjereni uz sintetički source transport i stvarnu bazu. Migracija 0020 prema izričitom zahtjevu uključuje sve dostupne module isključivo na postojećem FormaPoint projektu; ne mijenja izvore drugih organizacija. Ovo ostaje priprema, ne produkcijska objava niti završetak cijelog opsega modula.

Nastavak cjeline B: izvorni Kanban/statusni pregled, mjesečni kalendar i povezane evidencije s direktnim otvaranjem zapisa. Prikazi koriste stvarnu trenutačnu stranicu i korisničke modularne ovlasti. Ispravljen source alias filtra client_id → user_id za povezane narudžbe, provjeren transportnim testom. Ispravljeno uređivanje lokalnog vremena bez pomicanja UTC trenutka i usporedba vremenskih raspona s različitim pomacima. To ne zatvara preostale napredne postupke svih modula.

Provjera nastavka B: 42 unit i 20 domenskih/poslovnih rezultata prolaze, uz build/TypeScript/HTTP smoke. Stvarni Chromium tok dodatno potvrđuje CRM uređivanje kroz obrazac, povezanu aktivnost i otvaranje točnog zapisa, Kanban/kalendar sa stvarnim zadatkom te nepromijenjen UTC trenutak sastanka nakon uređivanja u Europe/Zagreb. Završno ponovno prolaze svih 35 osnovnih ekrana i mobilna navigacija. GitHub CI i Vercel preview prve native cjeline imaju success; produkcija i puni izvorni poslovni E2E i dalje čekaju preduvjete.

Dodatna zaštita proizvodnje odbija umnoške/zbrojeve komponenti izvan sigurnog cjelobrojnog raspona prije promjene skladišta; provjerena je potpuna odsutnost djelomičnog upisa. Domenski skup sada ima 21 prolazni rezultat. Obrazac pri nepromijenjenom vremenu čuva i postojeće sekunde/milisekunde, premda uređivanje koristi minutnu preciznost.

Nastavak FormaPoint kataloga/promocija: dodano šest tipiziranih evidencija (74 ukupno), source raspored/povijest cijena, opcije i njihove vrijednosti, dostava newslettera i rođendanske postavke. Native obrasci za cancel_service_price, set_promotion_new_subscribers i set_discount_banner imaju stvarne izvorne potpise i modularne zabrane. Izvorni katalog zadržava svoju bazu; samostalne promjene cijene stvaraju lokalnu nepromjenjivu povijest (0021). Uređivanje lokalnih zapisa sada čuva serverska polja paketa umjesto da ih izgubi. Prolaze 42 unit, 62 DB i 22 domenske provjere, build i TypeScript. Source mutacije testirane su sintetičkim transportom, bez živog slanja ili izmjene javne stranice.

Chromium nastavka kataloga je prošao: izmjena cijene kroz obrazac, automatski vidljiva povijest 10,00 → 23,45 EUR, unos povezane opcije, svi native ekrani, prethodni CRM/rokovi/vremenska zona i mobilni prikaz. HTTP smoke ostaje prolazan. Cjelina još čeka SQL/ključ i pozitivan izvorni test prije produkcije.


Povezani kontekst narudžbe (0022): readonly financijski/rokovni podaci, sigurno projicirani podaci naručitelja, narudžbine poruke/datoteke/ponude/uplate i dodatni prikazi stavki ponuda/rata/metapodataka dokumenata. Katalog dobiva grupu, ikonu, isticanje i redoslijed. Ugovor sadrži 77 evidencija; 43 unit, 62 DB i 22 poslovne provjere prolaze. Izvorni nested podaci naručitelja testom ne mogu provući nepoznati worker ključ; readonly polja nisu dopuštena u unosu.

Chromium potvrdio povezani kontekst: stvarna sintetička lokalna narudžba, potvrđena ručna uplata, readonly uplaćeni iznos i otvaranje upravo te uplate iz narudžbe. Prolaze i svi prethodni native ekrani/CRM/kalendar/katalog/mobilne provjere. Native iznos nije dokaz stvarne bankovne transakcije; živom izvoru nije pristupano.


Centar obavijesti (0023): stvarni podsjetnici vidljivi su u native sučelju, filteru nepročitanih i direktnom otvaranju zadatka. Nova same-origin cookie/bearer API ruta i stupčane read_at ovlasti ne dopuštaju mijenjanje sadržaja/primatelja. RLS čuva vlastitog primatelja i skriva upozorenje kada je zadatak/njegov modul nedostupan. Prolaze 23 poslovne provjere, 62 DB, build/TypeScript/HTTP smoke; Chromium dodatno potvrđuje stvarno generiranje podsjetnika, čitanje/filter/deep link i CSRF 403. Ostatak prethodnog browser skupa također prolazi. Source osobne obavijesti nisu pomiješane s identitetom AdmiNova računa.


CRM uvoz: dodan strogo tipizirani CSV parser (predložak/hrvatski headeri, BOM, navodnici, višeredni tekst, granice 500/256 KiB), projektna atomarna/idempotentna import API ruta i korisnički izbor skip/reject/allow za moguće duplikate. API odbija uvoz Auth korisnika u povezani source. Obrazac kontakta prikazuje slične zapise prije spremanja. 47 unit i 24 poslovne provjere prolaze, uključujući stvarni rollback serije, replay, promijenjeni fingerprint, izolaciju projekta i source zabranu. Build/TypeScript prolaze; vizualna provjera novog CRM toka u tijeku.

Chromium CRM provjera je završena: upozorenje na sličan kontakt, otvaranje postojećeg zapisa, povratak na popis i stvarni CSV uvoz s rezultatom 1 uvezen / 1 preskočen. Ispravljen je reload popisa nakon direktne poveznice na zapis istog područja. Prolazi i cijeli dosadašnji native/browser/mobilni skup bez iframea. HTTP smoke i TypeScript ostaju prolazni. Nema nove SQL migracije za ovaj CRM korak; aktualni bundle završava s 0023.


Vizualni identitet (0024): native izvoz SVG/PNG profilnog/punog logotipa, prozirna/bijela pozadina i izbor samostalnog projektnog predloška; FormaPoint zadržava vlastiti grafički znak i stvarni platform_name. Provenance pet vektorskih putanja dokumentiran je zasebno. Strogo read-only dijeljenje javnog naziva s branding modulom ne dopušta ostale settings podatke niti mutacije. Prolaze 49 unit, 62 DB, 24 poslovne provjere, build/TypeScript/smoke; Chromium je provjerio sadržaj stvarnog SVG preuzimanja, PNG dimenzije i alpha 0, mobilni prikaz i cijeli dosadašnji native skup. Ugovor sadrži 78 evidencija; ne tvrdi se da su svi napredni zahtjevi dovršeni. Aktualni ponovljiv SQL bundle završava s 0024; produkcijska/source aktivacija i dalje nije potvrđena.


## Izvorni moduli objavljeni — 2.12.2026.
Korisnik je potvrdio izvršenje dostavljene SQL nadogradnje i izričito zatražio GitHub main i Vercel Production build. PR #2 spojen je commitom f4c6ae4ead9cf58758487cd7534efddbae645a92; Vercel deployment CZK4guY9geknzr4tQ1HPU6XV3d1Y i GitHub CI imaju success. Stvarna domena https://administracija-seven.vercel.app vraća health 200/ready/connected, login 200, native poslovni API 401 bez prijave i 307 /workspace za stari ugrađeni UI URL.

Prijavljeni sintetički račun B potvrdio je workspace 200, vlastiti modulni katalog (najmanje 37 available), vlastiti centar obavijesti 200 te 404 za tuđi FormaPoint projekt. Testna sesija odjavljena je; nema source prijave, stvarnih korisničkih upisa, slanja e-pošte ili naplate. INTEGRATION_ENCRYPTION_KEY i vlasnikova projektna source prijava nisu verificirani tim testnim računom; pozitivna FormaPoint veza i puni napredni opseg ostaju otvoreni. Raniji navodi o neobjavljenoj native grani povijesni su.

## Kontekstualna navigacija i povezivanje — 2.12.2026.
Prema korisnikovoj snimci i zahtjevu, ravni popis svih modula zamijenjen je vodoravnim glavnim područjima i lijevim podizbornikom samo za odabrano područje. Aktivni modul otvara svoje evidencije i stvarne dostupne radnje (novi zapis, uvoz, članstva, uloge, portalne pozivnice). Korisnici sada imaju zasebne prikaze članova/profila, dodavanja člana i uloga. Postojeće deep poveznice ostaju valjane. Prava pisanja/provider dolaze iz serverom provjerenog projektnog opsega; read-only izvornik ne prikazuje lažne create radnje. Na mobitelu podizbornik je ladica s tekstom, Escape zatvaranjem i upravljanjem fokusom, bez stalne uske ikonske trake.

Nepostavljena FormaPoint veza ima strojni connection_required razlog i onboarding karticu koja upravitelja vodi na točnu projektnu stranicu povezivanja. Čitatelj bez upraviteljskih prava dobiva uputu upravitelju, bez nedostupne poveznice. Neaktivni moduli i RLS/API zabrane nisu uklonjeni. Korisnik je prijavio nedostajući serverski ključ, zatim potvrdio spremanje INTEGRATION_ENCRYPTION_KEY u Vercelu; završni Base64 '=' ostaje dio ključa. Nova produkcijska objava treba preuzeti konfiguraciju, potom vlasnik jednokratno odobrava stvarni FormaPoint račun. Lozinka/ključ nisu traženi u chatu.

52 unit provjere, build, TypeScript i HTTP smoke prolaze. Cijeli lokalni Chromium poslovni skup prošao je s novom navigacijom, uključujući svih 35 module ekrana i postojeće CRUD/transakcijske UI tokove; dodatna fokusirana provjera potvrđuje managerski/readonly prikaz povezivanja i mobilni izbornik/Escape. Izolirani izvorni projekt u tom testu nema token ni stvarne source pozive. Nova DB migracija nije potrebna. Produkcijska objava ovog UI nastavka je sljedeći korak.

Navigacija objavljena na main commitom 4c6897442bb37f4a7457388af630d43fa3750de3; GitHub CI i Vercel Production deployment BKQpq6Xez3JmLkQ6ut34k4YZDMBo imaju success. Stvarni produkcijski test sintetičkim računom prošao je horizontalni/kontekstualni SSR prikaz, osobni profil preko URL-a, vlastite obavijesti, 404 za tuđi FormaPoint projekt i CSRF 403. Nije bilo source zahtjeva ni korisničkih poslovnih upisa.

Nakon spremanja ključa i nove objave korisnik je kroz vlastiti FormaPoint administratorski račun prijavio status „Projektna veza je uključena. Ovlašteni članovi ovog projekta rade kroz AdmiNova module.” To je korisnička potvrda konfigurirane veze; agent nije preuzimao lozinku, ključ ili vlasnikovu sesiju. Ne predstavlja neovisnu potvrdu svih source poslovnih operacija. Napredni opseg iz REQUIREMENTS i dalje ostaje otvoren.

## Administratorske razine — 3.12.2026.

Dodana je operatorska migracija 0025: administrator sustava vrijedi za sve aktivne projekte, administrator organizacije samo za dodijeljenu organizaciju. Dodjele su privatne i projektne uloge ih ne mogu mijenjati; blokirani profili, neaktivni projekti i isključeni moduli ostaju zaštićeni. Radni prostor prikazuje stvarnu razinu ovlasti. Nema automatskog promoviranja po e-mailu.

Pripremljena skripta `docs/sql/supabase-administration-roles.sql` dodjeljuje potvrđeni AdmiNova Auth `admin@adminova.online` sustavu i `admin@formapoint.online` organizaciji postojećeg FormaPoint projekta. `info@formapoint.online` blokira u AdmiNovi te opoziva njezina članstva i aplikacijske sesije. Auth provjera i projektno povezivanje dodatno odbijaju poštanski račun; postojeća veza tim računom traži ponovno povezivanje administratorom. WebmailHR i izvorni FormaPoint nisu mijenjani.

Provjera: 53 unit, 64 PostgreSQL, 24 domain/workflow provjere, produkcijski build i TypeScript prošli. Operatorska skripta testirana je s potvrđenim/nepotvrđenim sintetičkim računima i ponovnom primjenom, uz rollback. Produkcijska dodjela još nije potvrđena: izravni PostgreSQL vraća EAI_AGAIN, potrebna je korisnička primjena SQL-a u AdmiNova SQL Editoru. UI ostaje kompatibilan prije migracije.

## Upravljanje projektima administratora sustava — 3.12.2026.

Na početnom pregledu sustavski administrator ima Novi projekt, Uredi, Obriši, prikaz obrisanih projekata i Obnovi. Projekt se kreira uz postojeću ili novu organizaciju; administrator se dodjeljuje postojećem potvrđenom AdmiNova Auth računu prema e-mailu, pri kreiranju ili naknadnom uređivanju. Dodjela je projektna i ne promovira račun u sustavskog/organizacijskog administratora. Organizacija postojećeg projekta ne premješta se zbog odvojenosti poslovnih podataka. Novi projekti počinju kao samostalni, s modulima Pregled, Korisnici i Postavke; ostali moduli uključuju se unutar projekta.

Migracija 0026 dodaje uske SECURITY DEFINER funkcije s provjerom stvarne sustavske dodjele. Nema direktnih tabličnih write grantova ni pristupa organizacijskim administratorima. Središnji API provjerava sesiju, domenu, Origin za cookie mutacije, stroga polja, potvrđeni Auth identitet, blokadu i reviziju. Neuspjela administratorska dodjela poništava cijeli projekt/novu organizaciju. Promjene i dodjele bilježe audit.

Brisanje zahtijeva točan naziv, označuje projekt obrisanim/arhiviranim i ukida pristup modulima te isključuje projektnu vezu. Poslovni podaci ostaju za obnovu; obnovljena veza zahtijeva novo odobrenje. Nema trajnog brisanja poslovnih podataka, Auth računa ili izmjena izvornog FormaPointa/WebmailHR-a/DNS-a.

Provjera: 53 unit, 71 PostgreSQL, 29 domain/API/workflow provjera, Next produkcijski build i TypeScript prošli. Chromium je provjerio stvarnu testnu AdmiNova prijavu, kreiranje organizacije/projekta, administratorsku dodjelu, uređivanje, potvrđeno brisanje, 404 obrisanog projektnog API-ja, obnovu, mobilni prikaz bez horizontalnog prelijevanja i opoziv sustavske dodjele. Svi upisi bili su u lokalnoj odvojenoj testnoj bazi; Auth administrator primatelj bio je sintetički testni zapis.

Produkcija zahtijeva primjenu objedinjene skripte `docs/sql/supabase-administration-roles.sql` (0025–0026 + prethodno dogovorene dodjele). Potrebna su oba potvrđena administratorska računa; njihovo postojanje i SQL primjena nisu potvrđeni.

## Portfolio — sve vrste datoteka, 7.12.2026.

AdmiNova Portfolio obrazac više ne traži samo PDF i jasno prikazuje 20 MiB. Na izričit korisnikov zahtjev pripremljena je i potrebna uska FormaPoint promjena: upload handler za sve formate, privatni Storage MIME upgrade i prisilno preuzimanje. Izvorna promjena je u draft PR-u https://github.com/nikolad4487-cell/formapoint/pull/4; ostali source moduli/računi/DNS nisu mijenjani. Status karantene i prava objave ostaju obvezni. Detalji i stvarna provjera: docs/PORTFOLIO_FILES.md. Produkcijska backend aktivacija čeka pristupni token ili korisničku primjenu paketa; prihvat non-PDF datoteka na produkciji još nije potvrđen.

## Portfolio do 1 GB — nastavak zahtjeva 7.12.2026.

Novi Portfolio klijent koristi izravni TUS prijenos u dijelovima od najviše 6 MiB, uz napredak, ponovno povezivanje i otkazivanje. Ograničenje je 1 GB (1024 MiB), a narudžbe ostaju na 20 MiB. Metapodatkovni API izdaje objektno odobrenje i šifriranu potvrdu vezanu uz lokalnu sesiju/projekt; Source provjerava stvarnu veličinu i transakcijski potvrđuje jedan karantenski zapis. Nema gigabajtnog proxyja, Edge arrayBuffera ili spremanja u AdmiNova bytea redove.

Pripremljena je dodatna FormaPoint migracija 0030, idempotentan objedinjeni SQL 0029–0030, izvorne funkcije i paket. Aktivacija na produkciji i globalni Storage limit i dalje čekaju pristupni token/korisničku konfiguraciju. Testovi i njihove granice navedeni su u docs/PORTFOLIO_FILES.md; browser test prenosi 32 MiB preko sintetičkog TUS endpointa, a ne 1 GB u produkciju.

## Dijagnostika Portfolio prijenosa — 7.12.2026.

Korisnik je potvrdio primjenu SQL paketa, ali nema spremljen deployment access token i Source funkcije još nisu potvrđene kao objavljene. Slijed 503 readiness + 400 legacy odgovara neaktivnoj nadogradnji uz stari PDF-only prijenos. Dodan je zaseban autorizirani GET za provjeru dostupnosti (200 uz ready=false, bez lažnog uspjeha prijenosa); POST i dalje odbija neaktivnu nadogradnju. Cookie GET ne zahtijeva mutacijski Origin, a POST ga i dalje provjerava. UI unaprijed prikazuje da SQL sam nije dovoljan i ima ponovnu provjeru. Ne-PDF i velike datoteke ne šalju se starom endpointu; mali PDF provjerava se po prefiksu prije kompatibilnog prijenosa. Dodana je stvarna SVG ikona i favicon redirect.

Korisnik je dostavio izvor addEventListener greške: chrome.storage/chrome.runtime i tui-image-editor selektor potvrđuju kod Chrome proširenja. U AdmiNova kod nije dodan lažni DOM element niti izmjena tog proširenja. Svježi Chromium nema aplikacijske pageerror greške.

Provjera: 54 unit, 29 API/domain provjera i Next produkcijski build/TypeScript. Stvarni Next cookie tok sa stvarnim sintetičkim Auth B računom i lokalnim PostgreSQL-om te eksplicitno sintetičkim Source HTTP-om potvrđuje readiness GET bez Origin, jasnu aktivacijsku poruku, izostanak loših non-PDF POST-ova, kompatibilan PDF, favicon 200 i nula app pageerrors. TUS protokolni test i dalje prenosi 32 MiB preko sintetičkog Storagea. To nije potvrda produkcijskog Source uploada ili objave backend funkcija.

## Portfolio aktiviran uz limit 50 MiB — 7.12.2026.

Korisnik je odabrao 50 MB nakon što je Supabase odbio 1 GB s HTTP 402; naplata/paket nisu mijenjani. Globalni limit potvrđen je kao 52428800 bajta, a klijent, metadata API i Edge koriste isti limit. Objavljene su samo FormaPoint funkcije admin-tools i portfolio-download (v2 ACTIVE), uz sigurnosne kopije i usporedbu objavljenog izvora. Read-only provjera potvrđuje SQL evidenciju, početni/završni RPC i privatni bucket bez MIME ograničenja. Povijesni DB/bucket strop 1 GB nije efektivni upload limit. Stvarni poslovni upload nije neovisno izveden; detalji provjere u docs/PORTFOLIO_FILES.md. Ovaj zapis zamjenjuje raniji status čekanja aktivacije.

## Pregled početne stranice i produkcije — 30.12.2026.

Uklonjen je zastarjeli opis faze 2 i neaktivne prijave; početna stranica vodi na postojeću prijavu i radni prostor te opisuje projektne module i ovlasti bez izmišljenih podataka. Lokalno su prošli 54 unit testa, TypeScript, produkcijski build, HTTP provjera početne i prijavne stranice te preusmjeravanje neprijavljenog radnog prostora. Chromium provjera širina 375, 768 i 1440 px nije našla horizontalno prelijevanje. To nije cjelovita revizija obrazaca, pristupačnosti ili svih modula.

Ranije navedena adresa administracija-seven.vercel.app vraća DEPLOYMENT_NOT_FOUND; admin.formapoint.online vraća FormaPoint HTML i ne potvrđuje AdmiNova health. Vercel popis navodi noviji READY produkcijski deployment bez Git metapodataka i prethodni deployment za 74db303; njihova funkcionalna istovjetnost nije potvrđena. Produkcija ovom promjenom nije zamijenjena.

Portfolio: pregledani su objektni potpis, x-signature, TUS endpoint i dovršavanje; dosadašnji testovi koriste sintetički transport. Uzrok prijavljenog stvarnog HTTP 400 nije potvrđen, kao ni stvarni prijenos i dovršavanje. Nije izmijenjena sigurnost niti se tvrdi da je problem riješen. Naziv share-modal.js nije pronađen u pregledanim izvornim stablima AdmiNove i FormaPointa; bez prijavljenog stacka ili reprodukcije nije moguće potvrditi koje ga proširenje ili drugi izvor učitava. Preostali opseg modula i zahtjeva ostaje otvoren prema dokumentaciji.
