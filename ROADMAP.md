# Razvojni plan

1. Kreiranje novog projekta.
2. Centralizirana arhitektura i baza podataka.
3. Autentifikacija i korisničko sučelje.
4. Superadministracija i modularni sustav.
5. CRM i poslovna administracija.
6. ERP, financije i poslovanje.
7. Zaposlenici, organizacija i projekti.
8. Korisnička podrška i portali.
9. Automatizacija, izvještaji i napredne funkcionalnosti.
10. Sigurnost, lokalizacija i testiranje.
11. Integracija FormaPointa.
12. Završno testiranje i povezivanje domena.

Svaka faza zahtijeva implementaciju, automatske funkcionalne i sigurnosne provjere, ispravke, regresiju, ažuriranje dokumentacije i zaseban commit. Blokirana obavezna provjera zaustavlja prijelaz u sljedeću fazu.
FormaPoint se ne pregledava niti povezuje prije uspješnog završetka faza 1–10. SkoleHR se ne povezuje.
Faza 2: najprije tenant model i testovi izolacije s dvije sintetičke organizacije; zatim domene, RBAC, moduli, audit i privatna pohrana. Supabase Auth uvoditi u fazi 3 bez javnog stvaranja superadministratora.
Potpuni kriteriji i funkcionalnosti svake faze nalaze se u docs/REQUIREMENTS.md.


1.12.2026.: na naknadni izričit zahtjev „poveži forma point” priprema se izolirani read-only adapter prije dovršetka ranijih faza. To ne zatvara preostale obveze niti mijenja izvorni FormaPoint/SkoleHR. Aktivno povezivanje traži zasebnu SQL pripremu/prijavu/provjeru; vidi FORMAPOINT_INTEGRATION.md.

1.12.2026.: korisnik je izričito zatražio cijelu administraciju s admin.formapoint.online u postojećem projektnom prikazu prije nastavka faze 3. Puni izvorni administratorski prikaz i BFF implementirani su lokalno; migracija 0008 / objava / pozitivan source dohvat ostaju uvjeti aktivacije. Detalji: docs/FORMAPOINT_ADMINISTRATION.md. Preostale faze nisu proglašene dovršenima.
