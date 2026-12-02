## 2.12.2026. — dodatni katalog i kampanje, priprema

Opcije/vrijednosti usluga, stvarna nepromjenjiva povijest lokalnih cijena, prikaz izvornog rasporeda cijena/dostave newslettera/rođendanskih postavki te native obrasci za otkazivanje rasporeda, nove pretplatnike u promociji i javni banner kupona. Migracija 0021 i ponovljiv SQL bundle. Izvorne poslovne provjere transporta koriste sintetički izvor; produkcija ostaje nepromijenjena.

## 2.12.2026. — izvorni AdmiNova moduli, priprema cjeline A

Uklonjen ugrađeni FormaPoint UI i zaseban build; dodano zajedničko izvorno sučelje 35 modula/68 evidencija, strogi ugovori, projektni izvori, modularne read/write ovlasti, transakcijski osnovni postupci i AES-GCM projektna veza s obnovom. Migracije 0009–0020 te atomski SQL/verifikacija pripremljeni su za postojeću AdmiNova bazu. Napredne funkcionalnosti i pozitivan source E2E ostaju otvoreni; [stvarni opseg](docs/NATIVE_MODULES.md). Ovaj nastavak još nije na produkciji.

# Promjene
## 0.1.0 — 29.11.2026.
Početna implementacija faze 1: Next.js aplikacija, hrvatski infrastrukturni pregled, health API, PostgreSQL migrator s checksumom, sigurnosna zaglavlja, automatski testovi i CI, razvojna dokumentacija. Nema poslovnih modula ni vanjskih integracija.

## Faza 2 — u izradi
Dodan privatni multi-tenant model s RLS-om, ovlastima, domenama i auditom. API za dopuštene projekte, operatorski bootstrap i DNS TXT verifikacija. Dodane stvarne PostgreSQL regresijske/sigurnosne provjere te CI korak. Supabase Storage i prijavni UI nisu implementirani.

### Privatna pohrana — nastavak faze 2
Upload s ograničenim streamom i validacijom, 60-sekundno potpisivanje preuzimanja, privatni Supabase Storage SQL/RLS, nepromjenjivi identitet dokumenta, SQL Editor nadogradnja i testovi izolacije. Nema produkcijske objave ni potvrđenog live Storage testa.

## 30.11.2026. — domene i pristup prijavi
Zajednički domain scope i novi PostgreSQL regresijski testovi; rotacija verifikacijskog tokena pri deaktivaciji. Na izričit zahtjev dodani /login, stvarna Supabase password prijava, ograničena HttpOnly sesija, /workspace potvrda i lokalna odjava. Faza 2 ostaje otvorena zbog neuspjele prijave testnih računa.

## 30.11.2026. — novi naziv AdmiNova
Naziv aplikacije promijenjen u AdmiNova: početna stranica, prijava, radni prostor, naslov preglednika, paket i dokumentacija. Postojeći tehnički DB identifikatori i nepromjenjive migracije zadržani su radi kompatibilnosti već instaliranih baza.

## 30.11.2026. — potvrđen stvarni Storage tok
Stvarni Supabase Storage test prošao je prijavu, prijenos/preuzimanje identičnih sintetičkih bajtova, izolaciju korisnika, zabranu isključenog modula/javnog pristupa i istek potpisane poveznice. Dodan opcijski test objavljenog Next.js API-ja; čeka dopuštenje točne Vercel domene u cloud mrežnim postavkama.

### Provjera udaljene baze
Aplikacija, migrator i operatorski alati eksplicitno provjeravaju TLS certifikat udaljenog PostgreSQL poslužitelja. Potvrđena nedostajuća Vercel DATABASE_URL postavka; poslovni API test ostaje blokiran konfiguracijom deploymenta.

### Pristup bazi i ograničenoj runtime ulozi
Potvrđen Vercel TLS/DB health 200. Projektni API sada koristi HTTP authority iza deployment adaptera. Izdvojena sigurnosna dijagnostika runtime_role_denied i pripremljen ponovljiv operatorski SET ROLE popravak, s regresijskim PostgreSQL testom bez superuser/bypassrls za aplikacijsku ulogu.

## Završna provjera infrastrukturnog opsega faze 2 — 30.11.2026.
Stvarni objavljeni Next.js/Auth/PostgreSQL/Storage tok prošao je izolaciju projekata, upload/finalizaciju, preuzimanje identičnih bajtova i tenant/modul zabrane. Dodano sigurno javno personaliziranje prijave za aktivne verificirane domene (naziv, opis, hex boja). Faza 3 ostaje djelomična; nema tvrdnje o dovršenosti poslovnih modula ili cijele sigurnosne revizije.

## Faza 3 — pripremljen prvi dio
Radni prostor s pravim projektima i obavijestima, profil, teme, HttpOnly refresh sesije, registar/opoziv, auth događaji i promjena lozinke s ponovnom provjerom. Lokalni sigurnosni i integracijski testovi prošli; nova objava čeka SQL 0005. Ostatak faze 3 nije proglašen završenim.

### Prvi dio faze 3 objavljen i potvrđen
Vercel test prijave/refresh/profile/local-global logout prošao. Lokalni browser desktop/mobile test prošao; dodani pristupačni nazivi mobilnih ikona, tema dostupna na mobitelu i ispravljen horizontalni overflow projekta. MFA/recovery/pozivnice i napredni prikazi ostaju otvoreni.


## 1.12.2026. — nastavak faze 3, pripremljen za SQL nadogradnju
Stvarni TOTP enrolment, MFA prijava i uklanjanje faktora, testirani na sintetičkom Supabase računu uz čišćenje. Storage helper zahtijeva MFA/cutoff/session revocation provjere; dodani PostgreSQL contract testovi. Pripremljen, zadano isključen PKCE oporavak lozinke s odvojenim recovery cookiejem. Nisu slane poruke ni mijenjane lozinke. Novi nastavak nije objavljen: najprije primijeniti novi Storage SQL. Faza 3 ostaje u izradi.


### 1.12.2026. — potvrđena objava MFA nastavka
Nakon potvrđene Storage SQL nadogradnje fee9271 prenesen je na main/Vercel. Stvarni Storage/auth/MFA testovi prošli su, uključujući izravne AAL1/AAL2 i opozvani JWT zabrane. Testni faktor uklonjen; e-mail recovery ostaje isključen. Auth/MFA skripte sada imaju opcijske izravne Storage regresijske provjere.


### 1.12.2026. — kartica projekta otvara pregled
Ispravljen prividno neaktivan klik na projekt: sada se otvara njegov pregled umjesto istog popisa. Navigacija i povratak rade na računalu i mobitelu, uz postojeću serversku provjeru članstva/RLS-a. Puni poslovni moduli ostaju u svojim razvojnim fazama.


## 1.12.2026. — pripremljen registar modula i dokumentni UI
Migracija 0006, katalog s realnim planned/available statusima, kontrolirana projektna aktivacija s auditom/ovisnostima te dokumentni popis/pretraživanje/cursor i browser prijenos/preuzimanje. Cookie mutacije traže Origin; Bearer klijenti ostaju podržani. Dodan inventar FormaPoint izvornika bez izmjena ili povezivanja njegove aplikacije/baze. Nova objava čeka SQL primjenu i provjeru. Nisu implementirani svi planirani moduli.


### Potvrđena objava registra i dokumentnog UI-ja
Nakon SQL 0006 potvrde 63225bf prenesen je na main/Vercel. Stvarni cookie upload/list/search/download prošao je, uz iste bajtove i izvorni naziv datoteke. Provjereni projektni/modul/role/CSRF i invalid Bearer guardovi. Dodana ponovljiva test:modules:live skripta sa zaštitom od nenamjernog testnog uploada. FormaPoint adapter ostaje planned.


## 1.12.2026. — pripremljen FormaPoint read-only adapter
Zasebna source prijava i ADMIN provjera, strogo ograničeni GET prikazi, osobni HttpOnly JWT cookie s hash-only registrijem po lokalnom user/project/session_id, opoziv i audit. Atomic 0007 bootstrap stvara zaseban projekt za potvrđenog AdmiNova admin@formapoint.online. Novo povezivanje nije objavljeno/potvrđeno; čeka SQL/mrežu/source prijavu. Izvorni FormaPoint nije izmijenjen.


### FormaPoint adapter objavljen
Nakon korisničke potvrde c762765 prenesen je na main/Vercel. Ruta, 401/403/400 zaštite i DB readiness potvrđeni su. Source administratorska prijava/dohvat podataka još nisu potvrđeni; završavaju se kroz vlasnikov račun u aplikaciji.
