# Sigurnost
Implementirano: Zod validacija konfiguracije; server-only konekcija; parametrizirani upiti; API bez poslovnih podataka i tajnih dijagnostičkih poruka; no-store za spremnost; sigurnosna zaglavlja; privatna metadata shema. Migracije izvršavaju isključivo verzionirani pouzdani SQL iz repozitorija.

CSP je početni: inline skripte potrebne Next renderiranju dopuštene su zasad; nonce CSP i testovi XSS slijede prije autentificiranih poslovnih stranica. Razvojni HMR može zahtijevati dodatnu lokalnu connect-src konfiguraciju; ne širiti produkcijsku politiku radi razvoja.

Nisu implementirani: Auth, RBAC, tenant RLS, rate limiting, CSRF za mutacije, privatni uploadi, GDPR procesi, sigurnosne kopije i obnova. Nema javnih mutacijskih API ruta ni administratorskog računa. Ne unositi stvarne osobne ili financijske podatke. Nije provedena potpuna sigurnosna revizija platforme.

Tajne samo u ignoriranoj .env.local ili sigurnim varijablama hostinga. Ne zapisivati tijela zahtjeva, lozinke, sesije ili poruke DB pogrešaka. Nemojte slati tajne u chat. Produkcija zahtijeva TLS prema bazi, zasebnu aplikacijsku ulogu i zasebnu migracijsku ulogu. Testna baza i produkcija moraju biti odvojene.
