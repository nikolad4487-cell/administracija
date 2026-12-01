# Moduli

Registar sadrži 37 opisanih modula. Osnovni Dokumenti imaju status available; ostali poslovni moduli i FormaPoint adapter su planned. Planirani modul nije funkcionalan proizvod i ne može se uključiti. Dokumenti podržavaju privatni prijenos, popis, pretraživanje, stranice rezultata i potpisano preuzimanje; napredni DMS još slijedi.

Projektna aktivacija traži project.manage i project.read, prolazi kroz kontroliranu SQL funkciju i ostavlja audit. Ovisnosti i obrnute ovisnosti provjeravaju se pod zaključavanjem projekta. Isključivanje ne briše podatke. URL/API/navigacija Dokumenata provjeravaju uključeni modul i korisničke ovlasti; pozadinski poslovi i globalna tražilica još nisu implementirani.

Implementacija, SQL preduvjeti, testovi i preostalo: docs/PHASE_4.md. Puni izvorni opseg: docs/REQUIREMENTS.md. FormaPoint inventar i mapiranje: FORMAPOINT_INTEGRATION.md. Nisu implementirani svi moduli samo zato što imaju zapis u registru.


U pripremljenoj 0007 verziji FormaPoint adapter dobiva available status za čitanje uz eksplicitnu source konfiguraciju i odvojenu ADMIN prijavu. Dostupan kod nije potvrda aktivne veze; novi projekt još čeka SQL/source prijavu i provjeru. Ostali lokalni poslovni moduli ostaju planned.
