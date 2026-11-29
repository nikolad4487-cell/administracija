# Sigurnost
Implementirano: Zod validacija konfiguracije; server-only konekcija; parametrizirani upiti; API bez poslovnih podataka i tajnih dijagnostičkih poruka; no-store za spremnost; sigurnosna zaglavlja; privatna metadata shema. Migracije izvršavaju isključivo verzionirani pouzdani SQL iz repozitorija.

CSP je početni: inline skripte potrebne Next renderiranju dopuštene su zasad; nonce CSP i testovi XSS slijede prije autentificiranih poslovnih stranica. Razvojni HMR može zahtijevati dodatnu lokalnu connect-src konfiguraciju; ne širiti produkcijsku politiku radi razvoja.

Nisu implementirani: Auth, RBAC, tenant RLS, rate limiting, CSRF za mutacije, privatni uploadi, GDPR procesi, sigurnosne kopije i obnova. Nema javnih mutacijskih API ruta ni administratorskog računa. Ne unositi stvarne osobne ili financijske podatke. Nije provedena potpuna sigurnosna revizija platforme.

Tajne samo u ignoriranoj .env.local ili sigurnim varijablama hostinga. Ne zapisivati tijela zahtjeva, lozinke, sesije ili poruke DB pogrešaka. Nemojte slati tajne u chat. Produkcija zahtijeva TLS prema bazi, zasebnu aplikacijsku ulogu i zasebnu migracijsku ulogu. Testna baza i produkcija moraju biti odvojene.

## Faza 2 — provjereno i preostalo
Implementirani su tenant RLS, projektni RBAC, kontrola statusa korisnika/članstva/projekta, dokumentnog modula, složeni tenant FK-ovi i append-only audit korisničkih promjena. Testovi napada izvršeni su na zasebnom PostgreSQL-u pod neprivilegiranom ulogom, ne pod ownerom.

Dokumentna tablica sadrži samo metapodatke i nasumični storage_key. Nema upload/download endpointa, javnih spremnika ni potpisanih poveznica. Privatna Supabase Storage pravila i stvarne provjere datoteka još nisu implementirani niti testirani. Ne smije se uključiti pohrana stvarnih datoteka prije toga. Integracijska configuration polja ne služe za pohranu tajni; šifriranje vjerodajnica pripada kasnijoj fazi integracija.

Pozitivni Auth API tok nije provjeren na stvarnom Supabase projektu jer njegove konfiguracije nema u ovoj cloud instanci. Krivotvoreni/anonimni zahtjevi odbijaju se; to nije dokaz dovršene autentifikacije faze 3. Produkcijske vjerodajnice ne slati u chat. Unijeti ih u sigurne postavke odgovarajućeg razvojnog okruženja. Pozivanje stvarnog projekta i primjena migracija na njega zahtijevaju zasebnu provjeru i backup.
