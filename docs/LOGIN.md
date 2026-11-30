# Prijava — ograničeni nastavak prema korisničkom zahtjevu
Korisnik je 30.11.2026. izričito zatražio pristup prijavnoj stranici prije dovršetka stvarnih provjera faze 2. `/login` je stvarna Supabase password prijava, ne demo ili bypass. Poveznica je dostupna na početnoj stranici.

Vercel mora imati NEXT_PUBLIC_SUPABASE_URL i NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY za isti projekt u Environment Variables, za odgovarajuće deployment okruženje. Cloud varijable ne prenose se na Vercel. Nakon izmjene varijabli potrebna je nova Vercel izgradnja.

POST /api/auth/login prihvaća samo JSON sa same domene (Origin provjera), do 4096 bajtova, s validacijom e-maila/lozinke. Podaci se poslužiteljski šalju Supabase HTTPS Auth servisu. Nema javne registracije ni kreiranja superadministratora. Pogreške su generičke i na hrvatskom. Supabase server provodi svoje auth limite; dodatni distribuirani rate limiter još nije implementiran.

Uspjeh postavlja host-only HttpOnly SameSite=Lax sesijski cookie; u produkciji koristi Secure i prefiks __Host-. Vijek je najviše 1 sat, bez refresh tokena, localStoragea ili dijeljenja kolačića među domenama. `/workspace` ponovno provjerava token na Supabase /user endpointu prije prikaza potvrde prijave. Ne prikazuje poslovne podatke niti dodjeljuje ovlasti. Bearer-only projektni/datotečni API nije prebačen na cookie autentifikaciju. Nema cookie-driven poslovnih mutacija.

POST /api/auth/logout provjerava Origin, briše lokalni cookie i vraća korisnika na /login. To nije globalna odjava niti revokacija svih tokena. Istek zahtijeva ponovnu prijavu. Oporavak lozinke, MFA, pozivnice, upravljanje sesijama i personalizacija login stranice po domeni ostaju u fazi 3; ne predstavljati tu fazu završenom.

Lokalno se provjeravaju /login, anonimna zabrana /workspace, Origin/CSRF odbijanje, neispravan/prevelik payload i HttpOnly/SameSite odjava. Produkcijska izgradnja i TypeScript trebaju proći. Pozitivan stvarni login zasad je blokiran jer obje spremljene kombinacije testnog e-maila i lozinke vraćaju invalid_credentials; korisnik je odgodio ispravak. Lozinke se ne zapisuje niti šalje u chat. Dok korisnik ne ispravi podatke, stranica legitimno prikazuje pogrešku prijave; ne uklanjati provjeru vjerodajnica.

Aktualizacija 30.11.2026.: nakon dodavanja novih računa obje stvarne Supabase prijave uspjele su. Provjeren je i lokalni Next.js login endpoint, sigurni cookie i zaštićeni /workspace za oba korisnika. Prethodni zapis o invalid_credentials odnosi se na stare spremljene račune. Vercel deployment i poslovna članstva nisu time provjereni; novi UID-ovi zahtijevaju ažuriranu pripremu testnih podataka.


Aktualizacija 30.11.2026.: stvarni objavljeni Next.js test sada prolazi vlastite projektne popise, upload/finalizaciju, identične preuzete bajtove te tenant/modul zabrane. Health je ready/connected; CA i SET ROLE grant su primijenjeni. Povijesni navodi iznad o tim blokadama više nisu aktualni. Detalji i granice su u DEVELOPMENT_PROGRESS.md.


Aktualni status faze 3: korisnik je primijenio SQL 0005, a objavljeni Vercel auth/session/profile test prošao je uključujući globalnu i lokalnu revokaciju te odbijanje starog cookieja. Desktop/mobile browser provjereni lokalno, bez isključivanja TLS provjere. Faza 3 ostaje u izradi; točan preostali opseg: docs/PHASE_3.md. Ranije upute o čekanju migracije/objave više nisu aktualne.
