# Izvorni moduli — radna verzija 2.12.2026.

Registar ostaje 37 modula; migracija 0009 čini 35 poslovnih modula dostupnima s temeljnim evidencijama, uz postojeće Dokumente i FormaPoint konektor. Dostupnost nije automatsko uključivanje niti puna dovršenost svih funkcija. Projektne aktivacije, ovisnosti i modularne ovlasti vrijede za navigaciju, URL, API, pregled i poslovne postupke. Izvor se postavlja zasebno po projektnom modulu.

Implementacijski ugovori: `src/lib/business/catalog.ts`, postupci: `src/lib/business/actions.ts`, source ugovori: `formapoint-contracts.ts`. Detaljan stvarni opseg, otvorene funkcije i aktivacija nove grane: [NATIVE_MODULES.md](docs/NATIVE_MODULES.md). Produkcija nije promijenjena ovom radnom verzijom.

---

# Moduli

Registar sadrži 37 opisanih modula. Osnovni Dokumenti imaju status available; ostali poslovni moduli i FormaPoint adapter su planned. Planirani modul nije funkcionalan proizvod i ne može se uključiti. Dokumenti podržavaju privatni prijenos, popis, pretraživanje, stranice rezultata i potpisano preuzimanje; napredni DMS još slijedi.

Projektna aktivacija traži project.manage i project.read, prolazi kroz kontroliranu SQL funkciju i ostavlja audit. Ovisnosti i obrnute ovisnosti provjeravaju se pod zaključavanjem projekta. Isključivanje ne briše podatke. URL/API/navigacija Dokumenata provjeravaju uključeni modul i korisničke ovlasti; pozadinski poslovi i globalna tražilica još nisu implementirani.

Implementacija, SQL preduvjeti, testovi i preostalo: docs/PHASE_4.md. Puni izvorni opseg: docs/REQUIREMENTS.md. FormaPoint inventar i mapiranje: FORMAPOINT_INTEGRATION.md. Nisu implementirani svi moduli samo zato što imaju zapis u registru.


U pripremljenoj 0007 verziji FormaPoint adapter dobiva available status za čitanje uz eksplicitnu source konfiguraciju i odvojenu ADMIN prijavu. Dostupan kod nije potvrda aktivne veze; novi projekt još čeka SQL/source prijavu i provjeru. Ostali lokalni poslovni moduli ostaju planned.
