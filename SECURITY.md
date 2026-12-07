## Središnje upravljanje projektima — 3.12.2026.

Migracija 0026 uvodi funkcije za čitanje organizacija/projekata i transakcijsko kreiranje, uređivanje, dodjelu projektnog administratora, brisanje i obnovu. Svaka provjerava aktivnu sustavsku dodjelu i neblokirani profil; organizacijske/projektne uloge ne dobivaju te ovlasti. Funkcije imaju fiksni search_path, PUBLIC nema izvršavanje i nema dodatnih direktnih tabličnih write grantova. API prihvaća samo središnju domenu, pouzdanu Auth sesiju, stroge podatke te Origin za cookie mutacije. Projektne administratorske dodjele provjeravaju potvrđeni Auth račun, mailbox zabranu i blokadu. Atomarna transakcija i revizije sprječavaju djelomično kreiranje i prepisivanje tuđih promjena. Organizacija postojećeg projekta ostaje nepromjenjiva.

Brisanje je obnovljivo: status archived i deleted_at, bez fizičkog uklanjanja poslovnih podataka. Takav projekt više nije dostupan poslovnim RLS politikama; projektna veza se isključuje i ne uključuje automatski obnovom. Audit ne sadrži lozinke, tokene ni korisničko tijelo zahtjeva. SQL aktivacija u produkciji još nije potvrđena.

## Administratorske razine — 3.12.2026.

Migracija 0025 odvaja operatorske sustavske/organizacijske dodjele od projektnih uloga. Aplikacijska DB uloga nema INSERT/UPDATE/DELETE ovlasti nad tim dodjelama, uključujući prijavljenog administratora. RLS temeljna funkcija provjerava aktivan profil, točan organizacijski/projektni par, aktivan projekt i poznatu dozvolu. Aktivacija modula i ograničenje domene ostaju obvezni. Dodjela se veže uz potvrđeni Auth UUID operatorskom skriptom, nikad samostalno prema e-mailu ili korisničkim metapodacima. Poštanska adresa info@formapoint.online odbija se na provjerenom Auth identitetu; operatorska aktivacija dodatno blokira profil i opoziva sesije/članstva. Izvorni poštanski sustav ostaje nepromijenjen. Produkcijska SQL primjena još nije potvrđena.

> Aktualizacija 2.12.2026.: nova radna grana koristi izvorne AdmiNova module; stariji opisi iframea i osobnog source cookieja niže povijesni su. Native verzija objavljena je 2.12.2026. nakon izričitog korisnikova zahtjeva; osnovne produkcijske Auth/tenant/API zaštite potvrđene su sintetičkim računom. Potpuna sigurnosna revizija i pozitivni source E2E nisu završeni.

## Izvorni moduli i projektne veze

Privatna poslovna pohrana ima složene tenant ključeve, tipizirane resurse/poveznice, RLS i modularne read/write ovlasti. Nepromjenjivi identitet, optimističke revizije, append-only audit bez sadržaja te pravila zaključanih dokumenata provode se poslužiteljski i u bazi. Skriveni povezani zapisi također sprječavaju arhiviranje roditelja. Vanjske reference pohranjuju samo provjereni identitet izvora; poslovni zapisi izvornika se ne kopiraju.

Knjiženje, ručna uplata, skladište i proizvodnja koriste transakcije, zaključavanja i provjerene iznose u centima. Replay ključ vezan je uz otisak postupka/podataka, bankovna referenca jedinstvena je unutar projekta. Portalni zahtjevi imaju vlastite owner/status zaštite; postojanje evidencije ne znači dovršen javni portal.

FormaPoint veza je projektna: upravitelj izričito odobrava delegiranje ovlaštenim članovima prema modularnim pravima. Source access/refresh tokeni šifriraju se AES-256-GCM uz obvezan zaseban serverski ključ i project/provider/remote UID kontekst. Browser ne dobiva source JWT. Obnova je serijalizirana, a lokalna sesija/članstvo, host/projekt, modul/ovlasti i source ADMIN provjeravaju se pri svakom pristupu; modularne ovlasti ponovno i nakon upstream odgovora. Izvorni MFA se ne zaobilazi. Promjena ključa bez reencrypta zahtijeva ponovno povezivanje. Prekid veze prekida aplikacijski pristup; ne obećava globalni provider logout svih sesija.

Generički REST/RPC browser proxy i stari osobni read-only put zatvoreni su. Native API bira ugovor/projekciju/tablicu i ne izlaže nepoznata/worker polja. Funkcijski/datotečni BFF dodatno provjerava vlasnički modul, jednokratni transport i njegove kvote/rokove. Izvorno uklanjanje može biti trajno te zahtijeva zasebnu potvrdu. Globalni CSP zabranjuje framing; stara /formapoint-ui ruta preusmjerava na radni prostor.

Potvrđeno lokalnim PostgreSQL/API testovima, stvarnim sintetičkim AdmiNova Auth računom i native Chromium tokom. Source transport u testovima je sintetički. Živa FormaPoint prijava/obnova i sve poslovne operacije ostaju neprovjerene. Serverska konfiguracija, SQL i pozitivni testovi preduvjeti su nove objave; detalji u [NATIVE_MODULES.md](docs/NATIVE_MODULES.md).

---

# Sigurnost
Implementirano: Zod validacija konfiguracije; server-only konekcija; parametrizirani upiti; API bez poslovnih podataka i tajnih dijagnostičkih poruka; no-store za spremnost; sigurnosna zaglavlja; privatna metadata shema. Migracije izvršavaju isključivo verzionirani pouzdani SQL iz repozitorija.

CSP je početni: inline skripte potrebne Next renderiranju dopuštene su zasad; nonce CSP i testovi XSS slijede prije autentificiranih poslovnih stranica. Razvojni HMR može zahtijevati dodatnu lokalnu connect-src konfiguraciju; ne širiti produkcijsku politiku radi razvoja.

Osnovna prijavna stranica naknadno je implementirana prema korisničkom zahtjevu; napredna autentifikacija, distribuirani rate limiting, GDPR procesi i backup/restore još nisu implementirani. Tenant RBAC/RLS i Bearer-only datotečne mutacije dodani su u fazi 2; vidi aktualni opis niže. Nema javnog provisioning API-ja ni platformskog administratorskog računa. Ne unositi stvarne osobne ili financijske podatke. Nije provedena potpuna sigurnosna revizija platforme.

Tajne samo u ignoriranoj .env.local ili sigurnim varijablama hostinga. Ne zapisivati tijela zahtjeva, lozinke, sesije ili poruke DB pogrešaka. Nemojte slati tajne u chat. Produkcija zahtijeva TLS prema bazi, zasebnu aplikacijsku ulogu i zasebnu migracijsku ulogu. Testna baza i produkcija moraju biti odvojene.

## Faza 2 — provjereno i preostalo
Implementirani su tenant RLS, projektni RBAC, kontrola statusa korisnika/članstva/projekta, dokumentnog modula, složeni tenant FK-ovi i append-only audit korisničkih promjena. Testovi napada izvršeni su na zasebnom PostgreSQL-u pod neprivilegiranom ulogom, ne pod ownerom.

Dodani su upload i potpisano preuzimanje, privatni Storage SQL i dokumentni lifecycle. Detaljne granice, pending stanja, mogućnost izravnog Storage pristupa, istek linkova i nedostatak malware skeniranja opisani su u docs/STORAGE.md. Lokalni SQL/RLS testovi nisu zamjena za test stvarnog Supabase servisa. Korisnik je potvrdio SQL primjenu; stvarni Storage test nakon nje prošao je. Integracijska configuration polja ne služe za tajne.

Pozitivan Auth i stvarni Supabase Storage tok sada su provjereni s dvije testne korisničke sesije: sadržaj datoteke, međutenantska zabrana, isključeni modul, javni pristup i istek potpisane poveznice. Izravni PostgreSQL TCP pristup iz clouda i dalje nije dostupan. Provjera objavljenog Next.js poslovnog API-ja nije izvršena: cloud proxy trenutačno blokira dostavljenu Vercel domenu. Produkcijske vjerodajnice ne slati u chat. To nije dokaz dovršene autentifikacijske faze 3 ili sigurnosne revizije cijelog proizvoda.

Aktualna ograničena prijava i sigurnost kolačića/Origin provjera: docs/LOGIN.md. Poslovni API i dalje koristi Bearer tokene. Pozitivni login i live Storage testovi prošli su; nema bypassa pogrešne lozinke. Objavljeni poslovni API još treba provjeriti.

Health provjera razlikuje samo fiksne kategorije DB neuspjeha (authentication_failed, tls_ca_untrusted, tls_certificate_expired, tls_hostname_mismatch, connection_failed, schema_missing, permission_denied, database_missing, database_unavailable). Ne vraća izvornu poruku, SQL upit, host, korisničko ime, lozinku ili stack trace. Testovi provjeravaju redakciju i nepoznate kodove. Te kategorije služe provjeri konfiguracije deploymenta, ne zamjenjuju funkcionalne testove.

Autenticirani projektni API može vratiti i fiksne kategorije runtime_role_denied / request_domain_invalid / central_domains_invalid. Ne izlaže izvorni SQL, poruke, lozinke ili tokene. SQL operatorski popravak ograničava se na SET pristup postojećoj NOLOGIN/NOBYPASSRLS ulozi, bez automatskog nasljeđivanja u PG16+. App promet i dalje ide kroz RLS; operatorska uloga mora biti provjerena prije primjene.


Aktualizacija 30.11.2026.: stvarni objavljeni Next.js test sada prolazi vlastite projektne popise, upload/finalizaciju, identične preuzete bajtove te tenant/modul zabrane. Health je ready/connected; CA i SET ROLE grant su primijenjeni. Povijesni navodi iznad o tim blokadama više nisu aktualni. Detalji i granice su u DEVELOPMENT_PROGRESS.md.


Faza 3 u pripremi: cookie mutacije zahtijevaju same-origin provjeru, profili i sesije imaju vlastite kolumne/RLS; JWT i refresh cookieji su HttpOnly i host-only. Registry sprječava obnavljanje opozvanih registriranih app sesija, cutoff odbija stare verificirane JWT-ove. MFA verified faktor zahtijeva AAL2; potpuni MFA UI nije dovršen. Detalji i granice globalne provider odjave: docs/PHASE_3.md. Nova DB migracija mora prethoditi objavi novog koda.


Aktualni status faze 3: korisnik je primijenio SQL 0005, a objavljeni Vercel auth/session/profile test prošao je uključujući globalnu i lokalnu revokaciju te odbijanje starog cookieja. Desktop/mobile browser provjereni lokalno, bez isključivanja TLS provjere. Faza 3 ostaje u izradi; točan preostali opseg: docs/PHASE_3.md. Ranije upute o čekanju migracije/objave više nisu aktualne.


1.12.2026. — novi nastavak faze 3: TOTP enrolment/challenge/remove i password-only gate provjereni stvarnim sintetičkim Supabase računom. Novi Storage helper provjerava auth.mfa_factors, AAL2, cutoff i opozvani session_id; lokalne SQL zabrane prošle, korisnik je potvrdio stvarnu SQL primjenu i nova verzija objavljena je. Stvarni Storage test potvrdio je zabranu opozvanog app JWT-a te zabranu AAL1 i dopuštenje AAL2 za korisnika s verificiranim MFA faktorom. Pripremljen recovery traži PKCE i provider-verificirani recovery AMR, zasebni HttpOnly cookie i MFA kad postoji. Oporavak zadano isključen; pozitivni e-mail/reset tok nije provjeren. Nema zaobilaženja izgubljenog TOTP-a. Potpisane datotečne poveznice vrijede do isteka 60 s. Vidi docs/PHASE_3.md.


Nastavak modula: cookie mutacije dokumenata/modula zahtijevaju isti Origin, a eksplicitni nevaljani Bearer odbija se i kada postoji valjani cookie. Token se prema Storageu prenosi isključivo poslužiteljski. Aktivacije traže projektne project.read i project.manage ovlasti; nema automatskog superadministratora. SQL funkcija odbija planirane module, neispunjene ovisnosti i tuđe/neaktivne projekte te blokirane korisnike. Katalog je čitljiv metapodatak, ne pristup poslovnim zapisima. FormaPoint inventar je analiza koda, ne provedena integracija.


Prethodni read-only FormaPoint adapter (0007): odvojeni provider Auth/ADMIN, nikakvo spajanje korisnika po e-mailu, source MFA AAL1 odbijen. Source JWT u HttpOnly/Secure host cookieju, u DB-u samo SHA-256 uz lokalni user/project/session_id. Svaki source GET ima fiksnu tablicu/projekciju i obvezan lokalni/remote gate; nema proizvoljnog URL-a, RPC-a, poslovnih POST mutacija ili service-role ključa. Auth signin/local logout jedine su source POST operacije. Ograničenja: max 1 h bez source refresh/MFA challenge; app logout ne jamči trenutačni source provider logout, ali opozvani/promijenjeni lokalni session_id onemogućuje pristup adapteru. Mreža i pozitivan live source dohvat još nisu provjereni.


Puna FormaPoint administracija (0008, lokalno pripremljena): eksplicitni access_mode=administration uključuje allowlistane tablice/RPC/Edge i izvorne web API-je kroz cookie-only BFF. I dalje se provjeravaju oba identiteta i source ADMIN/RLS, lokalni projekt/host/modul/session_id te opoziv. Browser SDK nema stvarni JWT; Auth token/admin i proizvoljni URL-ovi nisu dopušteni. Privatne order/portfolio datoteke prolaze izvorni download/review, bez direktnog Storage pristupa. Multipart transport ima RLS, 22 MiB tijelo, 3 MiB dio, 64 MiB ukupnu alokaciju, rok 10 min i jednokratni claim. Audit je bez payload-a, nema automatskog ponavljanja mutacija. Izolirani okvir dopušten je samo za vlastiti /formapoint-ui; ostatak AdmiNove zadržava frame-ancestors none. Poslovna pravila, provider tajne, webhookovi i podatci ostaju u FormaPointu. Produkcijska prijava i potpuni poslovni E2E još nisu potvrđeni. Detalji: docs/FORMAPOINT_ADMINISTRATION.md.

## Veliki Portfolio prijenosi — 7.12.2026.

Datoteke do 1 GB šalju se TUS-om direktno privatnom Source Storageu. Browser dobiva samo objektno potpisano odobrenje s rokom do dva sata; Source access/refresh JWT ostaje u šifriranoj vezi na poslužitelju. Dovršavanje zahtijeva valjanu lokalnu sesiju/projekt/content.write i AES-GCM potvrdu vezanu uz korisnika/sid/projekt/vezu/Source UID. Novi Source RPC-ovi i evidencija dostupni su samo service_role; generički bridge ne dopušta zaobilaženje novih postupaka. CSP je proširen samo za poznati upload put fiksnog izvora. Provjera stvarne veličine/mimetype-a i transakcija sprječavaju nepotpuni zapis, dvostruko dovršavanje i brisanje dovršenog rada pri kasnom otkazivanju.

Izdana Storage capability nije trenutačno opoziva; gubitak ovlasti sprečava potvrdu/objavu, ali ne jamči trenutačno zaustavljanje već odobrenog prijenosa bajtova. Otkazani/istekli objekti ostaju privatni i čiste se pri kasnijim pokretanjima. Token se ne pohranjuje u localStorage i nema nastavka nakon zatvaranja stranice. Produkcijska Source aktivacija/globalni file-size limit još nisu potvrđeni.

## Aktivirani Portfolio i efektivni limit — 7.12.2026.

Korisnik je odabrao 50 MB nakon što je Supabase odbio 1 GB s HTTP 402; naplata/paket nisu mijenjani. Globalni limit potvrđen je kao 52428800 bajta, a klijent, metadata API i Edge koriste isti limit. Objavljene su samo FormaPoint funkcije admin-tools i portfolio-download (v2 ACTIVE), uz sigurnosne kopije i usporedbu objavljenog izvora. Read-only provjera potvrđuje SQL evidenciju, početni/završni RPC i privatni bucket bez MIME ograničenja. Povijesni DB/bucket strop 1 GB nije efektivni upload limit. Stvarni poslovni upload nije neovisno izveden; detalji provjere u docs/PORTFOLIO_FILES.md. Ovaj zapis zamjenjuje raniji status čekanja aktivacije.
