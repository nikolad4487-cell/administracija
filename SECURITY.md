# Sigurnost
Implementirano: Zod validacija konfiguracije; server-only konekcija; parametrizirani upiti; API bez poslovnih podataka i tajnih dijagnostičkih poruka; no-store za spremnost; sigurnosna zaglavlja; privatna metadata shema. Migracije izvršavaju isključivo verzionirani pouzdani SQL iz repozitorija.

CSP je početni: inline skripte potrebne Next renderiranju dopuštene su zasad; nonce CSP i testovi XSS slijede prije autentificiranih poslovnih stranica. Razvojni HMR može zahtijevati dodatnu lokalnu connect-src konfiguraciju; ne širiti produkcijsku politiku radi razvoja.

Osnovna prijavna stranica naknadno je implementirana prema korisničkom zahtjevu; napredna autentifikacija, distribuirani rate limiting, GDPR procesi i backup/restore još nisu implementirani. Tenant RBAC/RLS i Bearer-only datotečne mutacije dodani su u fazi 2; vidi aktualni opis niže. Nema javnog provisioning API-ja ni platformskog administratorskog računa. Ne unositi stvarne osobne ili financijske podatke. Nije provedena potpuna sigurnosna revizija platforme.

Tajne samo u ignoriranoj .env.local ili sigurnim varijablama hostinga. Ne zapisivati tijela zahtjeva, lozinke, sesije ili poruke DB pogrešaka. Nemojte slati tajne u chat. Produkcija zahtijeva TLS prema bazi, zasebnu aplikacijsku ulogu i zasebnu migracijsku ulogu. Testna baza i produkcija moraju biti odvojene.

## Faza 2 — provjereno i preostalo
Implementirani su tenant RLS, projektni RBAC, kontrola statusa korisnika/članstva/projekta, dokumentnog modula, složeni tenant FK-ovi i append-only audit korisničkih promjena. Testovi napada izvršeni su na zasebnom PostgreSQL-u pod neprivilegiranom ulogom, ne pod ownerom.

Dodani su upload i potpisano preuzimanje, privatni Storage SQL i dokumentni lifecycle. Detaljne granice, pending stanja, mogućnost izravnog Storage pristupa, istek linkova i nedostatak malware skeniranja opisani su u docs/STORAGE.md. Lokalni SQL/RLS testovi nisu zamjena za test stvarnog Supabase servisa. Nove SQL promjene korisnik još treba primijeniti. Integracijska configuration polja ne služe za tajne.

Pozitivni Auth API tok nije provjeren na stvarnom Supabase projektu jer nema stvarnih korisničkih testnih sesija, a izravni PostgreSQL TCP pristup nije dostupan. Krivotvoreni/anonimni zahtjevi odbijaju se; to nije dokaz dovršene autentifikacije faze 3. Produkcijske vjerodajnice ne slati u chat. Unijeti ih u sigurne postavke odgovarajućeg razvojnog okruženja. Pozivanje stvarnog projekta i primjena migracija na njega zahtijevaju zasebnu provjeru i backup.

Aktualna ograničena prijava i sigurnost kolačića/Origin provjera: docs/LOGIN.md. Poslovni API i dalje koristi Bearer tokene. Pozitivni login i live Storage testovi ostaju blokirani; nema bypassa pogrešne lozinke.
