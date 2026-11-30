# Privatna pohrana — faza 2

## Primjena na razvojni Supabase
U SQL Editoru kao `postgres` pokrenuti **cijeli** `docs/sql/supabase-storage-setup.sql`. Generira se pomoću `npm run db:export-storage` iz temeljnih migracija i `supabase/storage.sql`. Postojeće migracije 0001–0003 istog checksuma preskaču se; dodaje se 0004. Sve je u jednoj transakciji. Ne treba ponovno stvarati projekt ili brisati podatke.

Rezultat mora sadržavati privatni spremnik `adminpoint-documents` (`public=false`, limit 2097152) i četiri migracije. Skripta odbija postojeći javni spremnik; ne pokušava ga tiho prebaciti u privatni. Ne mijenja tuđe spremnike ili politike. Ne koristi service-role ključ.

## Granice pristupa
Objekt ima put `organization_uuid/project_uuid/storage_key_uuid`. Supabase Storage provjerava `auth.uid()` iz verificiranog JWT-a, aktivno članstvo/projekt, neblokiran profil, dozvolu i aktivni dokumentni modul. Organizacija/projekt i ključ moraju odgovarati registriranom dokumentu. SECURITY DEFINER helper ima fiksni search_path; authenticated i anon dobivaju samo schema usage i izvršavanje pomoćne funkcije, ne izravan pristup poslovnim tablicama. Anon bez auth.uid() uvijek dobiva false za ovaj spremnik; mogućnost izvršavanja helpera čuva neovisnost politika drugih spremnika.

Restriktivna politika blokira pristup adminpoint spremniku i kada druga postojeća Storage politika široko dopušta pristup. UPDATE/overwrite i DELETE su zabranjeni korisnicima. Brisanje/životni ciklus u DMS fazi mora imati zaseban provjeren tijek. Postojeće administrativne/service-role vjerodajnice i dalje zaobilaze RLS; ne dijeliti ih korisnicima.

## API
`POST /api/v1/projects/{projectId}/documents`:
- `Authorization: Bearer <korisnički token>`; nema cookie autentifikacije niti service-role pristupa.
- `Content-Type` mora odgovarati tipu; `X-File-Name` je URI-kodiran naziv datoteke.
- Tijelo je sirovi sadržaj, ne multipart. Najviše 2 MiB, provjerava se stream bez povjerenja u Content-Length.
- Podržani su TXT/CSV (valjan UTF-8), PDF, PNG i JPEG uz podudaranje nastavka/MIME-a i početnog potpisa. Office i druge vrste zasad nisu podržane.
- Projekt i organizacija izvode se iz poslužiteljskog RLS upita, uz verificiranu domenu ili eksplicitni CENTRAL_APP_HOSTS. Unos organization_id u tijelu nema učinka.
- Stvara se pending metadata, upload se radi korisničkim tokenom, zatim metadata postaje available. Uspjeh je HTTP 201 tek nakon oba koraka.

`POST /api/v1/projects/{projectId}/documents/{documentId}/download`:
- Provjera sesije, domene, projektnog članstva, dokumentne read dozvole i available stanja.
- Vraća JSON s potpisanom poveznicom i `expiresIn:60`, Cache-Control:no-store, preuzimanje kao privitak. Poveznice su bearer vjerodajnice: ne zapisivati ih u logove i ne slati neovlaštenima.
- Već izdana poveznica može vrijediti do isteka čak i nakon opoziva članstva. Izravni Storage SDK pozivi ovlaštenog korisnika podliježu Supabaseovim pravilima/ograničenjima trajanja; API sam izdaje poveznice od 60 sekundi.

## Neuspjesi i sigurnosne granice
SQL i udaljeni objekt nisu jedna distribuirana transakcija. Nejasan timeout ostavlja pending metadata i mogući privatni objekt za operatorsko usklađivanje; API ne tvrdi da je upload uspio. Ponavljanje može stvoriti novi zapis. Nema automatskog brisanja objekata niti cleanup joba. Operator mora provjeriti Storage prije čišćenja. Zapis available nije moguće premjestiti na drugi storage_key/tenant; ključ i svojstva datoteke su nepromjenjivi.

MIME/potpis nisu antivirusna provjera. Nema inline pregleda ni tvrdnje da je PDF bez zlonamjernog sadržaja. Authenticated korisnik s upisnom dozvolom može koristiti Storage API izravno; bucket provodi veličinu i MIME, ne analizu potpisa. Potrebni su malware scanner, kvote/rate limiting i karantenski workflow prije šire produkcijske uporabe nepouzdanih priloga (plan faze 5/10). Koristiti samo sintetičke datoteke tijekom ovih provjera.

## Provjera
- `npm test`: validacija sadržaja i ograničenog streama.
- `TEST_DATABASE_URL=... npm run test:db`: regresija stvarnih tenant RLS pravila.
- `TEST_DATABASE_URL=... npm run test:storage`: stvarni PostgreSQL SQL/RLS testovi s minimalnim Auth/Storage ugovorom (fixture), dvije organizacije, zabrana overwrite/delete, gašenje modula i blokada korisnika. Samo lokalna *_test baza, fixture i podaci vraćaju se rollbackom. Ovo **nije** test pokrenutog Supabase Storage servisa.
- Build/typecheck i HTTP smoke uključuju odbijanje neautenticiranog uploada i potpisivanja.

Za stvarni end-to-end test prvo primijeniti SQL u razvojnom Supabase projektu, zatim koristiti dvije sintetičke korisničke sesije s različitim članstvima. Provjeriti upload, preuzeti identične bajtove, zabraniti tuđi dokument i javni URL te provjeriti istek potpisane poveznice. Ta provjera još nije izvršena. Korisnik je potvrdio izvršavanje temeljnih migracija i naknadne Storage nadogradnje; neovisni live rezultat još nije dobiven. Cloud i dalje nema izravnu PostgreSQL TCP vezu; nijedna promjena na udaljenoj bazi ne smatra se primijenjenom samo zato što je datoteka generirana.

U ovom cloud okruženju Node klijenti za HTTPS mogu trebati `NODE_USE_ENV_PROXY=1` pri pokretanju radi naslijeđenog proxyja. Ne uklanjati proxy/TLS provjeru. Produkcijski hosting mora imati zasebno sigurno postavljene varijable i stvarnu provjeru DB veze.

Read-only provjera instalacije: docs/sql/verify-supabase-storage.sql. Pokrenuti kao postgres u SQL Editoru; svi stupci trebaju biti true. Rezultat ne sadrži poslovne podatke ili tajne. Za stvarni prijenos i provjeru druge organizacije trebaju dvije postojeće sintetičke Auth sesije. Ne slati korisničke lozinke ni tokene u chat. Provjera Auth settings HTTP 200 ne potvrđuje prijavu tih korisnika.

## Stvarni test s dostavljenim UID-ovima (30.11.2026.)
Korisnik je dostavio dva User UID-a; nisu vjerodajnice. `docs/sql/prepare-storage-live-test.sql` provjerava da oba računa postoje i imaju potvrđenu e-mail adresu, zatim stvara samo označene sintetičke organizacije/projekte/uloge/članstva i pending dokumentne metapodatke. Projekt A ima dokumentni modul uključen, B isključen. Identifikatori su u tests/support/live-storage-fixture.json. Ne dodjeljuje se platformska ni organizacijska superadministracija. Ne mijenjaju se Auth računi, lozinke, status blokiranja ili postojeći poslovni podaci. Kolizija/razlika u postojeći fixture prekida cijelu transakciju umjesto resetiranja. Ponovljena primjena provjerena je lokalno.

1. Kao postgres u razvojnom Supabase SQL Editoru pokrenuti cijeli prepare-storage-live-test.sql; očekuju se dva retka (A true, B false).
2. U sigurne varijable cloud okruženja postaviti SUPABASE_TEST_USER_A_EMAIL, SUPABASE_TEST_USER_A_PASSWORD, SUPABASE_TEST_USER_B_EMAIL, SUPABASE_TEST_USER_B_PASSWORD za već stvorene sintetičke račune. Nikad ih ne slati u chat niti commitati.
3. `NODE_USE_ENV_PROXY=1 npm run test:storage:live` provjerava podudaranje Auth UID-a, prenosi sintetički tekst A, preuzima identične bajtove, odbija B→A, upload B uz ugašeni modul, javnu poveznicu i isteklu kratku potpisanu poveznicu. Nema signupa, pozivnica, stvarnih poruka ni service-role ključa. Varijable za prijavu nisu potrebne za uobičajeno pokretanje aplikacije i ukloniti ih nakon testiranja.

Live skripta još nije izvršena jer vjerodajnice testnih korisnika nisu dostupne. Ponovljeni upload A prihvaća samo duplicate odgovor, a zatim mora preuzeti identičan sadržaj; ostali upload neuspjesi prekidaju test. Testni objekt A ostaje privatno pohranjen, dokument pending; to je namjerno izravni Storage test bez pisanja u bazu iz HTTPS klijenta. Nije potvrda Next.js upload/finalization API-ja ili članstva na produkcijskom hostingu. Ne brisati objekte direktnim SQL upitima. Kasnije uklanjanje testnih objekata zahtijeva operatorski Storage postupak.

### Zamjena testnih računa (v2)
Novi računi uspješno se prijavljuju. Manifest i prepare-storage-live-test.sql sada ciljaju njihove UID-ove i odvojene v2 identifikatore organizacija/projekata/dokumenata. Stari fixture podaci i računi nisu obrisani niti izmijenjeni. Ponovno pokrenuti ažuriranu SQL pripremu u razvojnom projektu; ranije izvršena v1 priprema ne dodjeljuje ovlasti novim računima. Live test sada prolazi obje prijave, ali korak prijenosa/preuzimanja još nije prošao. Potvrđena je i lokalna Next.js prijava s pravim Supabase računima; to ne zamjenjuje test Storage/tenant podataka.

## Potvrđeni stvarni rezultat — 30.11.2026.
Nakon korisničke potvrde SQL pripreme, stvarni live Storage test prošao je cijeli tijek: oba Auth UID-a, upload i identični bajtovi A, zabrana pristupa B→A, zabrana uploada s ugašenim modulom B, zabrana javnog URL-a i istek potpisane poveznice. Sintetički objekt je namjerno zadržan privatno, metadata pending.

Objavljeni API test pokreće se s `APP_TEST_URL=https://administracija-seven.vercel.app NODE_USE_ENV_PROXY=1 npm run test:storage:live`. Skripta tada dodatno provjerava projektne popise A/B, stvarni Next.js upload/finalizaciju, preuzimanje identičnih bajtova i tenant/modul zabrane. Taj dio još nije izvršen jer proxy blokira Vercel domenu s CONNECT 403. Dodavanje domene spremljeno je u mrežni draft, nije time automatski primijenjeno. Objavljeni server mora imati vlastiti ispravan DATABASE_URL, Supabase URL/publishable key i CENTRAL_APP_HOSTS koji dopušta njegov hostname. Ne unositi testne korisničke lozinke u Vercel aplikaciju; one ostaju samo u testnom runneru.


Aktualizacija 30.11.2026.: stvarni objavljeni Next.js test sada prolazi vlastite projektne popise, upload/finalizaciju, identične preuzete bajtove te tenant/modul zabrane. Health je ready/connected; CA i SET ROLE grant su primijenjeni. Povijesni navodi iznad o tim blokadama više nisu aktualni. Detalji i granice su u DEVELOPMENT_PROGRESS.md.
