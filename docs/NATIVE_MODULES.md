# Izvorni AdmiNova moduli — cjelina A

Objavljeno na main/Vercel produkciji 2.12.2026. **To nije tvrdnja da su sve funkcije faza 5–9 završene.** Korisnik je zatražio da moduli imaju prednost pred ostatkom faza. Zbog toga svi moduli dobivaju izvorno sučelje i stvarne temeljne evidencije odmah, a potpuni opseg njihovih naprednih postupaka ostaje zaseban kriterij završetka.

## Arhitektura i opseg

Nema iframea, Vite kopije FormaPointa ni njegovog posebnog radnog prostora. Navigacija, popisi, pretraživanje, unos/uređivanje, arhiva, CSV izvoz i poslovni obrasci koriste zajedničke AdmiNova komponente. Organizacija i projekt biraju se u AdmiNova radnom prostoru. Izvor se bira poslužiteljski, zasebno po projektnom modulu; browser ne bira proizvoljni URL/bazu.

Samostalni moduli koriste privatnu `adminpoint.business_records` pohranu s tipiziranim ugovorima `src/lib/business/catalog.ts`, strogom poslužiteljskom validacijom, organizacijskim/projektnim RLS-om, modularnim read/write ovlastima, nepromjenjivim identitetom, optimističkom revizijom i auditom bez sadržaja. To je zajednička modularna pohrana, ne proizvoljan SQL/JSON editor za korisnika. FormaPoint ostaje vlasnik svojih poslovnih zapisa; lokalne evidencije koje nemaju izvorni ekvivalent ostaju dodatni AdmiNova podaci.

Izvorne evidencije: kontakti/prilike/aktivnosti; skice/predlošci e-pošte; urudžbeni zapisnik; ugovori; prihodi/rashodi; računi/stavke; kontni plan/temeljnice/stavke; katalog/kategorije/varijante; narudžbe/stavke/povijest/datoteke; dobavljači/narudžbenice; skladišne lokacije/promet; sastavnice/stavke/proizvodni nalozi; imovina/servisi; odjeli/zaposlenici/odsutnosti/rad; projekti/zadaci/kalendar; poruke; podrška/odgovori/upiti; članci baze znanja; zahtjevi klijenata/zaposlenika; pravila automatizacije; definicije prilagođenih polja; kuponi/plaćanja/povrati/ponude; stranice/portfolio; newsletter/pretplatnici/kampanje; SEO stranice/članci/recenzije/preusmjeravanja; branding; postavke; adresar i članstva/uloge.

Nadzorna ploča/analitika čitaju stvarne dostupne evidencije i financijske zbrojeve. Revizijski prikaz čita stvarni audit. Brojevi nisu ugrađene demonstracijske statistike. CSV izvozi samo trenutni prikaz i štiti početne znakove tabličnih formula. Nije izvoz cijele baze.

Provedeni i transakcijski testirani postupci: zaštita od zastarjelog spremanja; iste/protuorganizacijske poveznice; uravnoteženo knjiženje i zaključavanje temeljnice/stavki; skladište bez negativne zalihe pri istodobnim izlazima; potvrđivanje ručne uplate s idempotentnim request ID-om i jedinstvenom bankovnom referencom; atomarni utrošak sastavnica/primitak proizvoda; idempotentne obavijesti za dospjele zadatke. Izvorni katalog podupire pakete s očuvanim identitetima, provjerom pripadnosti usluzi i cijenama u centima. Članstva/uloge ograničene su na vlastiti projekt i posljednji upravitelj ne može sam sebi ukinuti pristup.

## Projektna FormaPoint veza i jedna svakodnevna prijava

Jedan upravitelj u Postavke projekta → Povezivanja odobrava postojeći FormaPoint ADMIN račun za taj projekt. Obrazac izričito potvrđuje da ovlašteni članovi projekta koriste vezu u skladu s odvojenim read/write ovlastima modula. To nije migracija korisnika/lozinki niti SSO između dvaju Auth servisa. Nakon postavljanja svakodnevni rad koristi samo AdmiNova prijavu; backend obnavlja izvornu sesiju. Izvorni MFA AAL1 i dalje se odbija, bez zaobilaženja faktora.

Access/refresh tajne šifriraju se AES-256-GCM s obveznim zasebnim `INTEGRATION_ENCRYPTION_KEY` (32 slučajna bajta, base64). Ključ ostaje u serverskoj Vercel varijabli, nikad u GitHubu, SQL-u, browseru ili chatu. Ciphertext je dodatno vezan uz projekt/provider/remote UID. Backup i rotacija ključa trebaju očuvati mogućnost dešifriranja; promjena ključa bez reencrypta traži novo odobrenje veze.

Obnova je serijalizirana po projektu. Izvorni identitet/ADMIN te lokalni račun, članstvo, sesija, host, adapter, uključivanje modula i read/write ovlasti (i prije i nakon izvornog poziva) provjeravaju se poslužiteljski. Jedan source origin nije moguće istodobno povezati na dva projekta. Izvorne poslovne mutacije ne ponavljaju se automatski pri nejasnom odgovoru. Dvije osobe s različitim AdmiNova sesijama imaju različite hashove privremenog prijenosa, iako koriste istu projektnu vezu. Shared connection nije dozvola drugim organizacijama.

Stari osobni source cookie više nije put svakodnevnog rada. Generički REST/RPC browser proxy i stari osobni read-only endpoint više nisu put pristupa; izvorne AdmiNova API rute odabiru fiksne projekcije, polja i postupke. Izlazni podaci izvornih evidencija projiciraju se na ugovor modula (bez worker claim tokena ili nepoznatih dodatnih polja). Novi BFF dodatno provjerava vlasnički modul svake tablice/RPC/Edge operacije, pa izravni URL ne zaobilazi isključeni modul. Datoteke ostaju iza izvornog upload/download/review/naplata pravila. Maksimalno tijelo privremenog multipart prijenosa 22 MiB, dio 3 MiB, kvota 64 MiB i rok 10 min ostaju iz migracije 0008.

## Aktivacija i postavke

1. U **AdmiNova** SQL Editoru izvršiti `docs/sql/supabase-native-modules.sql`; to su nove migracije 0009 nadalje, ne ponavljanje izvornog FormaPoint SQL-a. Baza FormaPointa se ne mijenja.
2. Izvršiti `docs/sql/verify-native-modules.sql`; sve true potvrđuje konfiguraciju i zaštite, ne pozitivnu source prijavu.
3. Postaviti novu serversku tajnu `INTEGRATION_ENCRYPTION_KEY` u Vercelu za odgovarajuća okruženja. Primjer lokalnog generiranja: `openssl rand -base64 32`; rezultat se unosi samo u Vercel varijablu tipa Secret. Ne koristiti NEXT_PUBLIC prefiks i ne slati vrijednost u chat.
4. Objaviti provjereni commit, zatim u AdmiNovi otvoriti Povezivanja postojećeg FormaPoint projekta i jednom odobriti source račun.
5. Potvrditi pozitivan dohvat, obnovu veze i odabrane postupke na dogovorenim testnim zapisima. Automatizirani testovi ne šalju stvarne e-poruke ni plaćanja i ne mijenjaju korisničke podatke izvornika.

Prema izričitom zahtjevu, migracija 0020 uključuje sve dostupne module na postojećem FormaPoint projektu. Samo eksplicitno mapirani moduli koriste FormaPoint izvor; ostali rade s vlastitim AdmiNova evidencijama tog projekta. Za druge organizacije dostupnost ne znači automatsko uključivanje ili dodjelu ovlasti. Uključivanje i ovisnosti ostaju projektni izbor administratora.

## Otvoreni opseg cjeline B

Temeljna evidencija **nije** potpuni opseg ranijih zahtjeva. Posebno još treba provjeriti/dovršiti: puni SMTP/IMAP sandučići i privitci; potpuno fiskalno/računovodstveno izvještavanje i PDF dokumenti; puni paketi/opcije/promocije i svi izvorni FormaPoint pomoćni postupci; javni/personalizirani portali; napredni HR obračuni; uređivač radnih procesa i raspoređeni worker; ugrađivanje prilagođenih polja u ostale obrasce; potpuno prilagodljive ploče/izvještaji; vanjske integracije drugih providera. Podatkovni unos u ta područja ne dokazuje da vanjska usluga ili cijeli proces radi. Funkcije iz FORMAPOINT inventara uspoređuju se prije konačnog zatvaranja integracije.

Cloud pristup source hostovima i dalje nije pozitivno potvrđen. Agent nema vlasnikove FormaPoint vjerodajnice. Nijedna pozitivna source poslovna operacija nije proglašena izvršenom samo zato što je endpoint implementiran.

## Povratak

Prije primjene/objave postojeća objava ostaje nepromijenjena. Nakon nadogradnje isključiti projektnu vezu ili pojedini modul; podaci ostaju u svom vlasničkom sustavu. Stari FormaPoint URL ostaje dostupan, DNS nije mijenjan. Sigurnosne migracije i već izvršene namjerne poslovne promjene ne poništavati destruktivnim DROP-om. Povratak aplikacijskog commita planirati zajedno s aktivnim vezama i migracijskim statusom.

## Nastavak cjeline B — prikazi i povezane evidencije

Dodani su Kanban za ugovorene statuse, mjesečni kalendar za sastanke/rokove i povezane evidencije u detaljima zapisa. Klik na povezanu aktivnost ili narudžbu otvara točan zapis i odgovarajući AdmiNova modul; čitanje ponovno provjerava uključivanje i ovlasti. Prikazi koriste trenutačnu stranicu rezultata (najviše 50), uz jasno označeno ograničenje i stranice/pretragu. Kanban je pregled; promjene statusa i dalje prolaze postojeće obrasce/poslovne postupke. Nema povlačenja kartice koje bi zaobišlo izvorna pravila.

Uređivanje datuma čuva stvarni vremenski trenutak pri povratnom spremanju u vremenskoj zoni uređaja; datum s drugim UTC pomakom uspoređuje se po stvarnom trenutku. Kalendar i vremenske oznake pregleda trenutačno koriste Europe/Zagreb. Potpuna konfigurabilna projektna lokalizacija ostaje otvorena.


## Nastavak FormaPoint kataloga i promocija

Dodatnih šest tipiziranih evidencija (ukupno 74): opcije usluga, vrijednosti opcija, raspored i povijest cijena, dostava newslettera i postojeće postavke rođendanskih promocija. Izvorne evidencije i postupci koriste stvarne izvorne tablice/RPC ugovore; njihov provjereni schema fixture proširen je iz istog izoliranog SQL izvoza, bez poslovnih redaka. Novi postupci otkazuju zakazanu cijenu, uključuju/isključuju nove potvrđene pretplatnike u promociji te postavljaju/uklanjaju javni banner kupona. Source pravila, privole i ovlasti ostaju na snazi. Slanje ili promjena javnog bannera nisu izvršeni na živom sustavu radi testiranja.

Samostalni katalog također podržava opcije i njihove vrijednosti. Promjena njegove cijene transakcijski bilježi nepromjenjivu povijest; uređivanje ne briše serverske podatke o paketima. Raspored cijena/dostava kampanja/rođendanske postavke u ovom koraku čitaju povezani izvor, a ne predstavljaju dovršen samostalni scheduler ili mail provider.

Aktualni SQL bundle uključuje i 0021. Ako je prethodni bundle već primijenjen, cijeli se može sigurno ponoviti; verifikacija mora potvrditi i novu migraciju.


## Povezani rad s narudžbom

Ponude, rate, potvrđene uplate, poruke, povijest i datoteke imaju ugovorene veze s narudžbom. Nova područja čitanja su stavke ponuda, rate plaćanja i metapodaci financijskih dokumenata (77 evidencija ukupno). Detalji narudžbe prikazuju readonly uplaćeni iznos, troškove i izvorne rokove. Predviđeni podaci naručitelja imaju zasebne oznake; iz njih se poslužiteljski uklanjaju nepoznati ugniježđeni ključevi. Readonly financijska i paketna polja nisu prihvatljiv korisnički unos. Izvorni službeni dokumenti nisu zamijenjeni fiskalizacijom u AdmiNovi.

Katalog je proširen grupom, ikonom, redoslijedom i isticanjem usluge. Za veze iz ovog nastavka služi 0022, uključena u isti ponovljiv SQL bundle. Izvorne poslovne provjere i dalje trebaju živu vezu nakon aktivacije.


## Centar obavijesti

AdmiNova centar čita stvarne korisnikove sistemske obavijesti i poslovne podsjetnike iz provjere rokova. Podržava filter nepročitanih, stranice, osvježavanje, označavanje pročitanim/nepročitanim i otvaranje pripadajućeg zapisa. Modul koji više nije dostupan ne može otkriti sadržaj starog podsjetnika. Ovlasti nad read_at stupcem i RLS odbijaju promjenu sadržaja/primatelja i čitanje ili označavanje tuđih obavijesti. Raspoređeni worker, dostava e-poštom/push i odvojene osobne obavijesti izvornog FormaPoint računa ostaju otvoreni. Za centar je potrebna 0023 iz istog SQL bundlea.


## CRM uvoz i provjera duplikata

Samostalni kontakti podržavaju CSV do 500 redaka/256 KiB, UTF-8 i standardne navodnike/višeredni tekst. Predložak i hrvatska zaglavlja izvoza su podržani. Unos je strogo ograničen na kontaktna polja; proizvoljni tenant/role stupci nisu prihvatljivi. Uvoz je jedna transakcija s idempotentnim identifikatorom i otiskom sadržaja. Ponovljeni isti zahtjev ne udvostručuje zapise, a promijenjen zahtjev s istim identifikatorom odbija se.

Korisnik bira preskakanje, potpuno odbijanje serije ili izričito dopuštanje mogućih duplikata prema e-mailu, OIB-u ili telefonskim znamenkama unutar projekta. To nije automatsko spajanje niti potpuna međunarodna normalizacija kontakata. Obrazac prije spremanja dodatno prikazuje slične postojeće zapise po e-mailu/OIB-u i omogućuje njihovo otvaranje. FormaPoint Auth korisnici ne stvaraju se CSV uvozom; upravljaju se izvornim postupcima/pozivnicama. Novi CRM korak ne traži dodatnu DB migraciju nakon 0023.


## Vizualni identitet i izvoz

Zajednički branding modul izvozi profilnu oznaku 1024 × 1024 i puni logotip 1800 × 560 kao SVG/PNG, s prozirnom ili bijelom pozadinom. Samostalni projekti koriste vlastite nazive/boje iz biblioteke predložaka i generirane inicijale. Povezani FormaPoint koristi njegov postojeći grafički znak te stvarni platform_name iz izvornika. Kopiran je samo proizvodni vektorski znak, s [navedenim izvorom](FORMAPOINT_BRAND_ASSETS.md); prethodno ugrađeno aplikacijsko sučelje nije vraćeno.

Ugovor brand_identity (0024; 78 evidencija ukupno) daje branding čitatelju samo id/platform_name. Ne daje settings čitanje ili pisanje; zahtjev za select=* i pokušaj promjene naziva tom rutom odbijaju se. Source neuspjeh ne zamjenjuje se lažnim lokalnim nazivom. Native biblioteka nije alat za uređivanje slika ili kopiranje vanjskih logotipa s proizvoljnih URL-ova.

Naziv se XML-escapea, boje su ograničene na hex vrijednosti. Chromium potvrđuje stvarno preuzeti SVG, PNG 1024 × 1024 i prozirni kut (alpha 0), uključujući mobilni prikaz. Source provjera naziva i zabrane širih postavki koristi sintetički transport; živa veza i dalje čeka aktivaciju.


## Potvrđena produkcijska objava — 2.12.2026.

Korisnik je potvrdio SQL i izričito zatražio spajanje/production build. PR #2 spojen je na main commitom f4c6ae4ead9cf58758487cd7534efddbae645a92. GitHub CI i produkcijski Vercel build imaju success. Stvarna domena vraća health ready/connected, login 200, novu poslovnu API zaštitu 401 i preusmjeravanje starog /formapoint-ui/index.html na /workspace.

Prijavljeni sintetički testni račun potvrdio je produkcijski workspace 200, native katalog s najmanje 37 dostupnih modula, vlastiti centar obavijesti i 404 za tuđi FormaPoint projekt. Nisu stvarani korisnički poslovni zapisi niti mijenjan izvorni sustav. To ne potvrđuje vlasnikovu živu FormaPoint prijavu, serverski encryption key niti svaku izvornu poslovnu funkciju; oni se provjeravaju kroz Povezivanja i odobrene testne zapise.

## Navigacija po glavnim područjima

Vodoravni izbornik grupira module u Pregled, Korisnike, Prodaju, Financije, Operativu, Tim i projekte, Sadržaj, Podršku i Postavke. Lijevo su samo moduli te skupine, evidencije aktivnog modula i dopuštene radnje. Izravne poveznice podržavaju odabranu evidenciju, nove obrasce i uvoz; korisnički prikazi odvojeni su na članove/profile, dodavanje člana, uloge i portal/adresar. Pozivanje portalnog korisnika otvara postojeći stvarni postupak s potvrdom; dodavanje glavnog člana koristi postojeći AdmiNova račun i ne glumi dovršeno globalno Auth kreiranje.

Main kategorije, podkartice i radnje filtriraju se prema uključenim modulima i projektnim read/write pravima. Source readonly kontakti nemaju lokalno stvaranje/uvoz. Nepostavljena veza nudi upravitelju izravno povezivanje; ostali korisnici trebaju upraviteljsko odobrenje. Mobilni prikaz koristi punu širinu sadržaja i zaseban podizbornik koji se zatvara i tipkom Escape. Ovaj korak ne zahtijeva novi SQL.

Produkcijska navigacija i nove poveznice potvrđene su 2.12.2026. (main 4c68974, CI/Vercel success). Korisnik je nakon nove objave potvrdio uključenu projektnu FormaPoint vezu kroz vlastiti račun. Ključ i lozinka nisu slani u chat. Neovisni potpuni source poslovni E2E i napredni zahtjevi ostaju otvoreni.
