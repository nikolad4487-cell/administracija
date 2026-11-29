# Baza podataka
Faza 1 ima samo privatnu shemu `adminpoint_meta`: `schema_migrations` (verzija, SHA-256, vrijeme) i `installation` (identitet aplikacije). RLS je uključen, pristup public ulozi opozvan. Nema poslovnih podataka.

`npm run db:migrate` zahtijeva DATABASE_URL, koristi transakciju i advisory lock, provjerava checksum te odbija promijenjene primijenjene migracije. Nema automatskog destruktivnog rollbacka. Nove izmjene uvijek su nove migracije; prije produkcijske migracije izraditi i provjeriti backup.

Sljedeća faza: organizacije, projekti, domene, profili, članstva, RBAC, moduli, aktivacije, postavke, integracije, obavijesti, audit, sigurnosni događaji i automatizacije. Tenant identifikatori i složeni strani ključevi moraju spriječiti miješanje projekata. Obavezni stvarni RLS testovi pod neprivilegiranom ulogom. Novac: PostgreSQL numeric, decimalna biblioteka u aplikaciji.
