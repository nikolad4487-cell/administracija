# Promjene
## 0.1.0 — 29.11.2026.
Početna implementacija faze 1: Next.js aplikacija, hrvatski infrastrukturni pregled, health API, PostgreSQL migrator s checksumom, sigurnosna zaglavlja, automatski testovi i CI, razvojna dokumentacija. Nema poslovnih modula ni vanjskih integracija.

## Faza 2 — u izradi
Dodan privatni multi-tenant model s RLS-om, ovlastima, domenama i auditom. API za dopuštene projekte, operatorski bootstrap i DNS TXT verifikacija. Dodane stvarne PostgreSQL regresijske/sigurnosne provjere te CI korak. Supabase Storage i prijavni UI nisu implementirani.

### Privatna pohrana — nastavak faze 2
Upload s ograničenim streamom i validacijom, 60-sekundno potpisivanje preuzimanja, privatni Supabase Storage SQL/RLS, nepromjenjivi identitet dokumenta, SQL Editor nadogradnja i testovi izolacije. Nema produkcijske objave ni potvrđenog live Storage testa.
