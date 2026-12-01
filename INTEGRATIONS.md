# Integracije
Nijedna vanjska poslovna integracija nije aktivna. Stvarno povezivanje FormaPointa i dalje traži zaseban provjeren adapter. Na nov korisnički zahtjev 1.12.2026. ranije su pripremljeni inventar izvornika i mapa modula, vidi FORMAPOINT_INTEGRATION.md. SkoleHR nije u opsegu. Nema pristupa postojećim bazama, domenama ni autentifikaciji drugih aplikacija.

Budući adapteri: ograničene ovlasti, šifrirane vjerodajnice, rotacija, provjera webhook potpisa, idempotencija, audit i eksplicitni vlasnik podataka. Stvarno slanje e-pošte zahtijeva konfiguriran račun; stvarne financijske transakcije nisu dopuštene tijekom testiranja.


Na izričit korisnikov zahtjev pripremljen je read-only FormaPoint adapter (0007) za odvojeni projekt i račun admin@formapoint.online. Čeka udaljenu SQL pripremu, mrežni pristup za provjeru i source administratorsku prijavu; nije potvrđeno aktivno povezivanje. Nema source DB izmjena, service-role ključa ili poslovnih mutacija. Detalji: FORMAPOINT_INTEGRATION.md.
