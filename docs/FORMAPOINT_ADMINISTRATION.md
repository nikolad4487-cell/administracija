> Povijesni opis prethodne iframe integracije. Korisnik ju je zamijenio zahtjevom za izvornim AdmiNova modulima. Aktualna arhitektura, aktivacija i granice: [NATIVE_MODULES.md](NATIVE_MODULES.md).

# Potpuna FormaPoint administracija u AdmiNovi

Pripremljeno 1.12.2026. na izričit korisnikov zahtjev prije nastavka faze 3. Kod je objavljen na glavnoj Vercel aplikaciji 2.12.2026. nakon korisnikove potvrde SQL-a. Vercel i CI prošli su; health i negativne API zaštite potvrđeni su uživo. **Pozitivan vlasnikov pristup izvorniku i poslovne operacije još nisu potvrđeni**.

## Aktivacija

1. U SQL Editoru **AdmiNova Supabase projekta** izvršiti cijeli [supabase-formapoint-administration.sql](sql/supabase-formapoint-administration.sql). To je atomski, ponovljiv bundle migracija 0001–0008 i konfiguracije samo postojećeg FormaPoint projekta `cba6b7cd-5090-4576-9f4e-0400c388c6da`. Traži točno jedan postojeći potvrđeni AdmiNova račun `admin@formapoint.online`; ne stvara Auth korisnika i ne mijenja FormaPoint bazu.
2. Pokrenuti [verify-formapoint-administration.sql](sql/verify-formapoint-administration.sql): svi stupci trebaju biti `true`. To potvrđuje konfiguraciju, ne produkcijsku prijavu.
3. Nakon primjene SQL-a prenijeti ovaj AdmiNova commit na GitHub main i pričekati uspješan Vercel build. Nisu potrebne nove tajne niti izmjene izvornog FormaPoint deploya/DNS-a.
4. Na postojećem projektnom URL-u prijaviti se u AdmiNovu kao vlasnik projekta, pa u zasebnom FormaPoint obrascu svojim postojećim **FormaPoint ADMIN** računom. Lozinke se ne šalju u chat. Povezivanje nije automatski SSO po e-mail adresi.
5. Potvrditi stvarni dohvat i odabrane obrasce na dogovorenim testnim zapisima. Plaćanja, slanje poruka/newslettera i promjene stvarnih korisnika zahtijevaju svjesnu radnju administratora. Testovi ovog nastavka ih nisu izvršavali u produkciji.

Regeneriranje bundlea: `npm run db:export-formapoint-admin`.

## Što je uključeno

Svih 27 administratorskih ruta iz [inventara](formapoint-feature-map.json) koristi postojeće FormaPoint komponente: pregled, narudžbe i detalji, katalog i uređivanje usluge/paketa/cijena, stranice, portfolio, newsletter, identitet, upiti, kategorije, ponude, plaćanja, korisnici i detalji, kuponi/promocije, audit, izvještaji, SEO/GEO, postavke, dizajn sustav, poruke i razgovori, datoteke, podrška i obavijesti. Nije izrađena druga baza poslovnih podataka niti prepisana pravila izračuna cijena/naplate.

Integracijska komponenta je izvorni administratorski prikaz u okviru AdmiNova radnog prostora. Koristi se zaseban Vite build radi kompatibilnosti postojećeg React Router sučelja. Ulaz uključuje samo administrativne rute; javna stranica i korisnički portal nisu nov deploy/kopija na novoj domeni. Zajedničke izvorne komponente ostaju ovisnosti administratora. Izvorna revizija i prilagodbe evidentirane su u `integrations/formapoint-ui/PROVENANCE.md`; izvorni repozitorij nije izmijenjen.

## API, podatci i zaštite

Isti `/api/v1/projects/:id/formapoint` upravlja izvornom prijavom i odjavom. `/bridge/session` vraća samo sigurne korisničke metapodatke. `/bridge` prosljeđuje dopuštene PostgREST tablice/RPC, Edge funkcije i tri postojeća web API-ja. Stvarni JWT izvornog administratora ostaje u HttpOnly/Secure cookieju, a browser SDK dobiva samo nesigurnosni kompatibilnosni marker. Nema service-role pristupa, migracije lozinki ili kopiranja poslovnih zapisa. Lokalni registar čuva hash, projekt, korisnika i lokalni session_id; ovlasti obaju sustava provjeravaju se pri svakom zahtjevu. Allowlista i izvorna RLS/poslovna pravila zajedno ograničavaju operacije. Proizvoljan proxy URL, Auth admin/token i webhook endpoints nisu izloženi.

Datoteke narudžbi i portfolia idu kroz postojeće Edge download/review kontrole, bez izravnog zaobilaženja karantene. Dopuštene direktne Storage operacije ograničene su na payment-icons, payment-barcodes i promotion-images. Potpisane datotečne poveznice ostaju kratkotrajne izvorne ovlasti.

Multipart tijela veća od 3 MiB šalju se u dijelovima do 3 MiB kroz privremeni AdmiNova RLS transport; najviše 22 MiB ukupno, 64 MiB zajedničke alokacije, rok 10 minuta, jedan claim za završni poziv. Bajtovi se ne mijenjaju. Podatci se brišu nakon završetka/odustajanja; istekli zapisi brišu se pri sljedećem prometu, a ako je pg_cron već instaliran i periodički. Migracija ne uključuje ekstenziju ni plaćenu infrastrukturu. Bez postojećeg crona fizičko brisanje nakon isteka čeka promet; istekli sadržaj više nije čitljiv kroz RLS.

Operacijski audit čuva metodu/naziv/ishod, bez sadržaja poruke, lozinke ili JWT-a. Nejasan rezultat mutacije ne ponavlja se automatski. Vanjski checkout otvara se korisničkim klikom na provjerenom izvornom platnom hostu, uz postojeća FormaPoint pravila i povratne URL-ove. Poruke se osvježavaju autentificiranim pollingom svakih 5 s dok je prikaz vidljiv, umjesto izlaganja source JWT-a WebSocketu. Automatsko stvaranje webmail sandučića pri otvaranju nije pokrenuto: postoji ručni ponovni pokušaj.

## Granice i provjere

Izvorna sesija traje najviše sat vremena pa je potrebna ponovna prijava; nema source refresha ni source MFA challenge sučelja. Izvorni MFA AAL1 račun ostaje odbijen. To se ne predstavlja kao potpuno potvrđena kompatibilnost svih mogućih Auth konfiguracija.

API ima rok do 300 s, upstream 270 s za izvorne dulje newsletter operacije. Dostupno trajanje ovisi o Vercel konfiguraciji; aplikacija ne povećava paket, kvote slanja ili limite izvornog providera. Izvorni webhookovi i newsletter/mail workeri ostaju u FormaPointu, nisu duplicirani u AdmiNovi. Promjena vanjske autentifikacije izvornog web API-ja tražila bi novu kompatibilnu prilagodbu; ne mijenjati postojeće tajne na slijepo.

Cloud proxy trenutačno blokira pristup source hostovima (CONNECT 403). U nacrt okruženja dodani su Supabase source i admin.formapoint.online uz očuvane ranije domene; spremljen nacrt nije aktivna mrežna dozvola. Vercel koristi odvojenu mrežu. Pozitivan produkcijski source login/read/write još nije potvrđen. Agent nema vlasnikove source vjerodajnice i ne koristi A/B testne lozinke na drugom sustavu.

Lokalno: build/TypeScript, 34 unit, 52 DB, 16 Storage, 10 domain/role, 69 izvornih UI testova; izvorni poslovni SQL testovi u odvojenom disposable PostgreSQL-u daju 462 prolazne tvrdnje. Browser test koristi **sintetički gateway**, sve administratorske rute i testne obrasce/prijenos; nije dokaz živog source povezivanja. Točni rezultati browser provjere bilježe se i u DEVELOPMENT_PROGRESS.md.

## Povratak

Prekinuti vezu u AdmiNovi ili isključiti projektni FormaPoint modul/integraciju. Stari FormaPoint ostaje dostupan na izvornom URL-u; DNS se ne mijenja. Za povratak starog read-only prikaza operatorski vratiti konfiguraciju integracije na `read_only:true` i ukloniti `access_mode`; podatci izvornika nisu migrirani. Isključivanje adaptera ne poništava poslovne promjene koje je administrator prethodno namjerno izvršio u izvornom sustavu.
