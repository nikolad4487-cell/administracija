# Native model — radna verzija 2.12.2026.

Migracije 0009–0021 dodaju tipiziranu zajedničku pohranu `business_records` s resource/module ugovorima, složenim tenant FK-ovima, RLS-om, revizijama i auditom; `business_operations` za transakcijske postupke/replay; `business_alerts`; šifrirane `project_connections`; metapodatke projektnih izvora i vanjske referentne identitete. JSONB podaci nisu slobodni korisnički editor: API prihvaća isključivo ugovorena polja, a DB provodi identitet, tenant i kritične invarijante.

Novac se prenosi kao sigurni cijeli centi; u bazi se zbraja numeric/bigint. Privatna shema nije izložena Data API-ju. Vanjska veza ne kopira poslovne zapise FormaPointa; pohranjuje ciphertext sesije i provjerene reference. Aktivacija, preduvjeti i ograničenja: [NATIVE_MODULES.md](docs/NATIVE_MODULES.md). Povijesni fazni opisi slijede.

---

# Baza podataka
Faza 1 ima samo privatnu shemu `adminpoint_meta`: `schema_migrations` (verzija, SHA-256, vrijeme) i `installation` (identitet aplikacije). RLS je uključen, pristup public ulozi opozvan. Nema poslovnih podataka.

`npm run db:migrate` zahtijeva DATABASE_URL, koristi transakciju i advisory lock, provjerava checksum te odbija promijenjene primijenjene migracije. Nema automatskog destruktivnog rollbacka. Nove izmjene uvijek su nove migracije; prije produkcijske migracije izraditi i provjeriti backup.

Sljedeća faza: organizacije, projekti, domene, profili, članstva, RBAC, moduli, aktivacije, postavke, integracije, obavijesti, audit, sigurnosni događaji i automatizacije. Tenant identifikatori i složeni strani ključevi moraju spriječiti miješanje projekata. Obavezni stvarni RLS testovi pod neprivilegiranom ulogom. Novac: PostgreSQL numeric, decimalna biblioteka u aplikaciji.

## Faza 2 — implementirani temelj
Migracije 0002 i 0003 dodaju privatnu shemu `adminpoint` s organizacijama, projektima, domenama, profilima, članstvima, ulogama, ovlastima, registrom i aktivacijama modula, postavkama, integracijskim metapodacima, obavijestima, auditom, sigurnosnim događajima, automatizacijskim definicijama i dokumentnim metapodacima. Složeni FK-ovi sprječavaju miješanje organizacije/projekta/uloge. Klijenti, zaposlenici, financije i predlošci dodaju se u svojim poslovnim fazama, ne kao univerzalna JSON skladišta.

`adminpoint_user` je NOLOGIN/NOBYPASSRLS uloga. Svi korisnički upiti idu kroz `withTenant`: SET LOCAL ROLE i transakcijski user_id, koji mora doći isključivo iz pouzdanog Supabase provjeravatelja. Identitet nikada ne uzimati iz bodyja ili X-User-ID. SET LOCAL ne curi među pooled transakcijama. SQL vjerodajnica ne smije biti dostupna korisnicima. Schema se ne izlaže Supabase Data API-ju. Ne dodjeljivati anon/authenticated ulogama privilegije nad njom.

Pomoćna SECURITY DEFINER funkcija `allowed` ima fiksni search_path i provjerava neblokiran profil, aktivno članstvo/projekt i konkretnu dozvolu. Vlasnik tablica ostaje migracijska uloga radi nerekurzivne provjere članstva; aplikacijska uloga nije vlasnik. Runtime login mora biti član adminpoint_user bez SUPERUSER/BYPASSRLS i bez vlasništva tablica. U produkciji tu ulogu dodjeljuje operator; nema automatskog stvaranja ili ispisivanja lozinki.

Upisi postavki i dokumentnih metapodataka podliježu RLS-u. Članstva, uloge i aktivacije mijenja samo privilegirani operator do faze 4. Audit triggeri bilježe stvarne promjene postavki/dokumenata/članstava/dozvola/modula/domena bez sadržaja zapisa. Runtime ne može unositi ili mijenjati audit. Operatorski upisi imaju actor_id null ako nema autentificiranog korisničkog konteksta; baza ne glumi korisnički identitet.

Testovi: koristiti isključivo zasebnu bazu naziva koji završava `_test`, primijeniti migracije, zatim `TEST_DATABASE_URL=... npm run test:db`. Testovi se izvršavaju s NOLOGIN runtime ulogom unutar transakcije i na kraju vraćaju sintetičke podatke rollbackom.


Privatna pohrana faze 2: vidi docs/STORAGE.md. Jedinstvena SQL Editor nadogradnja: docs/sql/supabase-storage-setup.sql (uključuje 0004 i privatne Storage politike). Lokalno testirano; na stvarnom Supabase projektu primjena i end-to-end provjera još nisu potvrđene.


0005_auth_sessions.sql dodaje profiles.sessions_revoked_before, own display_name INSERT/UPDATE kolumne/RLS, auth_events, auth_sessions i ograničene SECURITY DEFINER funkcije vlastite/globalne revokacije. Nema javnih admin grantova ni automatskog članstva. Detalji: docs/PHASE_3.md.


Migracija 0006_module_registry.sql proširuje adminpoint.modules metapodacima i statusima; dodaje kontroliranu set_project_module funkciju. Ne daje korisnicima izravan upis u katalog/aktivacije, ne dodjeljuje članstva ni project.manage i ne mijenja FormaPoint shemu. Audit aktivacija koristi postojeći trigger. Priprema SQL Editora: docs/sql/supabase-modules-setup.sql i verify-supabase-modules.sql.


Migracija 0007_formapoint_readonly.sql: privatni RLS formapoint_sessions s token hashom i lokalnim user/project/session_id + potvrđenim remote UID/istekom/opozivom. Nema lozinki ili plaintext tokena u DB-u. Kontrolirane SECURITY DEFINER funkcije imaju fiksni search_path i gate na projektne ovlasti/modul/izvor. Nema izravnih session INSERT/UPDATE granta. Source aktivacija zahtijeva eksplicitnu read_only integraciju na pinned originu. Operator bootstrap dodjeljuje samo novi zaseban projekt potvrđenom admin@formapoint.online računu.
