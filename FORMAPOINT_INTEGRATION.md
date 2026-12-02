> Korisnik je 2.12.2026. odbio ugrađeno izvorno sučelje. Trenutni smjer su izvorni AdmiNova moduli s projektnom vezom i zasebnim vlasništvom podataka. Nova radna implementacija/aktivacija i otvoreni opseg: [docs/NATIVE_MODULES.md](docs/NATIVE_MODULES.md). Ranija objava i nacrti ispod ostaju povijesni, ne potvrda dovršenosti ovog cilja.

> Aktualni nastavak: **puna administracija implementirana lokalno; nije još produkcijski aktivirana/provjerena**. Aktivacija SQL 0008, opseg svih 27 ruta, sigurnost, testovi i rollback: [docs/FORMAPOINT_ADMINISTRATION.md](docs/FORMAPOINT_ADMINISTRATION.md). Raniji odjeljci niže opisuju inventar i prethodnu read-only objavu.

# FormaPoint — inventar i plan povezivanja

Analiza izvornog koda repozitorija [nikolad4487-cell/formapoint](https://github.com/nikolad4487-cell/formapoint/tree/252917dadc3cd572aa2d1ae794aa0c1950e014d6), commit `252917dadc3cd572aa2d1ae794aa0c1950e014d6`, 1.12.2026. Korisnik je dostavio Vercel projekt carnet-s-projects/formapoint i zatražio module za FormaPoint. Repozitorij je pronađen pod istim GitHub vlasnikom; veza ovog commita s navedenim Vercel deploymentom nije neovisno potvrđena. Inventar opisuje kod, ne jamči da je svaka funkcionalnost postavljena ili ispravno konfigurirana na produkciji. Nisu korištene FormaPoint vjerodajnice ni baza, nisu pokrenute njegove skripte, instalacije, build ili deploy. Radni checkout izvornika ostao je neizmijenjen.

Ovaj zahtjev pomiče pripremu modula ispred preostalog dijela faze 3. Faza 3 se ne smatra dovršenom. FormaPoint ostaje zasebna aplikacija; ovdje se priprema AdmiNova, bez zamjene postojećeg sustava, autentifikacije, poslovnih podataka ili DNS-a. SkoleHR nije povezan.

## Sve pronađene administratorske rute
Izvor: src/main.tsx, izostavljen je catch-all 404. Strojno čitljiva mapa: docs/formapoint-feature-map.json. Naziv module u mapi opisuje buduće odredište; nije tvrdnja da adapter ili cijeli modul rade u AdmiNovi. notifications zasad ima postojeći osnovni projektni prikaz, ne kompletan sinkronizirani centar.

| Ruta | Modul AdmiNove | Status povezivanja |
|---|---|---|
| `/admin` | `dashboard` | postojeći FormaPoint; adapter nije povezan |
| `/admin/narudzbe` | `orders` | postojeći FormaPoint; adapter nije povezan |
| `/admin/narudzbe/:id` | `orders` | postojeći FormaPoint; adapter nije povezan |
| `/admin/usluge` | `catalog` | postojeći FormaPoint; adapter nije povezan |
| `/admin/usluge/nova` | `catalog` | postojeći FormaPoint; adapter nije povezan |
| `/admin/usluge/:id` | `catalog` | postojeći FormaPoint; adapter nije povezan |
| `/admin/stranice` | `content` | postojeći FormaPoint; adapter nije povezan |
| `/admin/portfolio` | `content` | postojeći FormaPoint; adapter nije povezan |
| `/admin/newsletter` | `newsletter` | postojeći FormaPoint; adapter nije povezan |
| `/admin/vizualni-identitet` | `branding` | postojeći FormaPoint; adapter nije povezan |
| `/admin/upiti` | `support` | postojeći FormaPoint; adapter nije povezan |
| `/admin/kategorije` | `catalog` | postojeći FormaPoint; adapter nije povezan |
| `/admin/ponude` | `invoices` | postojeći FormaPoint; adapter nije povezan |
| `/admin/placanja` | `payments` | postojeći FormaPoint; adapter nije povezan |
| `/admin/korisnici` | `access` | postojeći FormaPoint; adapter nije povezan |
| `/admin/korisnici/:id` | `access` | postojeći FormaPoint; adapter nije povezan |
| `/admin/kuponi` | `promotions` | postojeći FormaPoint; adapter nije povezan |
| `/admin/audit-log` | `audit` | postojeći FormaPoint; adapter nije povezan |
| `/admin/izvjestaji` | `analytics` | postojeći FormaPoint; adapter nije povezan |
| `/admin/seo` | `seo` | postojeći FormaPoint; adapter nije povezan |
| `/admin/postavke` | `settings` | postojeći FormaPoint; adapter nije povezan |
| `/admin/dizajn-sustav` | `branding` | postojeći FormaPoint; adapter nije povezan |
| `/admin/poruke` | `communications` | postojeći FormaPoint; adapter nije povezan |
| `/admin/poruke/:id` | `communications` | postojeći FormaPoint; adapter nije povezan |
| `/admin/datoteke` | `documents` | postojeći FormaPoint; adapter nije povezan |
| `/admin/podrska` | `support` | postojeći FormaPoint; adapter nije povezan |
| `/admin/obavijesti` | `notifications` | postojeći FormaPoint; adapter nije povezan |

## Funkcionalnosti koje se moraju očuvati
- Usluge i kategorije: paketi/varijante, opcije i vrijednosti, javni slugovi, ikone, cijene prema ponudi, povijest i rasporedi cijena. Provjereni izvori: admin/catalog.tsx, service-packages.tsx, scheduled-prices.tsx, migracije 0013/0019/0020/0021.
- Narudžbe: košarica, prijavljeni/gost kupac, stavke i zaključane cijene, ponude, povijest statusa, naručiteljevi podatci, priprema usluge, poruke, privitci i isporuka/prikazi radova. Novi cjenik ne smije promijeniti postojeće iznose.
- Naplata: Stripe checkout/webhook, bankovno plaćanje i barkod, Aircash/PayPal postavke, modeli plaćanja, rate/predujmovi, povrati, obrada/naknade i konačni rok uplate. Opis prisutnosti koda nije potvrda aktivirane naplate. Ne izvršavati stvarne transakcije.
- Popusti: kuponi, prve narudžbe, pravila metoda plaćanja, osobne/zakazane/rođendanske promocije i nove pretplate. Primjena mora ostati idempotentna, s izvornim evidencijama uporabe.
- Korisnici: potvrđeni identiteti, administratorske uloge, kontaktni podatci, rođendani, preferencije obavijesti i pozivi zaposlenicima. FormaPoint i AdmiNova UID ne smatraju se istim identitetom bez eksplicitne mape.
- E-pošta/marketing: newsletter pretplatnici, privole/odjave, predlošci, kampanje, isporuke i worker; webmail registracija/sinkronizacija preko api/webmail-sync.js. Ništa od toga se ne pokreće iz ove analize.
- Sadržaj: stranice, portfolio, datoteke portfolija, logo/vizualni identitet, društvene poveznice i dizajnerske komponente.
- SEO: stranice/članci, redirecti, pregledi/odobravanje, opažanja, integracije, IndexNow poslovi i javni SEO API-ji. Ne slati IndexNow zahtjeve niti mijenjati indeksiranje tijekom testiranja.
- Podrška: upiti/kontakt, zahtjevi podrške, poruke, interne/korisničke obavijesti, audit i izvještaji.
- AI pomoćnik: zasebna Edge funkcija ai-assistant i povezane komponente; provider, troškovi, pristup i redakcija sadržaja traže dodatnu provjeru. Nije uključen u AdmiNovi.

## Izvorne tablice i API-ji
Relevantne tablice iz migracija, grupirano bez preuzimanja zapisa:

| Područje | Izvorne tablice |
|---|---|
| Identitet | profiles, user_roles, notification_preferences |
| Katalog | services, service_categories, service_variants, service_options, service_option_values, service_price_history, service_price_schedules |
| Prodaja | carts, cart_items, orders, order_items, order_status_history, quotes, quote_items |
| Datoteke i komunikacija | order_files, order_messages, portfolio_items, contact_requests, support_tickets, support_messages |
| Naplata | payments, payment_installments, payment_methods, payment_processing_settings, payment_provider_events, refunds, invoices_metadata |
| Promocije | promo_codes, promo_code_uses, promotion_campaigns, promotion_deliveries, birthday_promotion_settings, birthday_promotion_issues |
| Newsletter | newsletter_subscribers, newsletter_templates, newsletter_campaigns, newsletter_deliveries, newsletter_optouts |
| Sadržaj i SEO | content_pages, site_settings, seo_pages, seo_articles, seo_redirects, seo_reviews, seo_observations, seo_integrations, seo_indexnow_jobs |
| Sustav | business_settings, audit_logs, notifications, notification_outbox, rate_limits |

Edge funkcije: admin-tools, ai-assistant, checkout, contact, download, notify, portfolio-download, promotions, stripe-webhook, upload.

Statički pronađeni frontend RPC pozivi dodatno su navedeni u docs/formapoint-feature-map.json; dinamički izbori i svako pojedino SQL pravilo traže detaljan pregled prije povezivanja.

Vercel API datoteke: indexnow.js, public.js, seo.js, webmail-sync.js. Frontend većinom koristi Supabase tablice/RPC, a ne zaseban stabilan AdmiNova integracijski ugovor. Postojeće administrativne funkcije ne smiju se proglasiti sigurnim međusustavskim API-jem bez pregleda granularnih ovlasti.

## Vlasništvo podataka i plan adaptera
| Podatci | Glavni sustav | Plan |
|---|---|---|
| Postojeći FormaPoint korisnici, usluge, narudžbe, naplata, kuponi, sadržaj | FormaPoint | Ograničen serverski adapter, prvo read-only; svaka kasnija mutacija eksplicitno mapirana i auditirana |
| AdmiNova organizacije, administracijski projekti, članstva i lokalni moduli | AdmiNova | Postojeći tenant/RLS model; bez javne dodjele administratorske uloge |
| Vanjski identiteti | svaki sustav za vlastiti račun | Eksplicitno mapiranje source_system + external_id; ne spajati po e-mailu |
| Sinkronizacija | izvorni sustav za poslovne zapise | Event ID/idempotency key, cursor, retry i konfliktna pravila prije prvog uvoza; bez masovnog kopiranja baza |

Sljedeći konkretni moduli nakon registra/dokumenata: katalog/paketi/cjenici → klijenti → narudžbe i ponude → plaćanja/naknade/popusti → komunikacija/podrška → sadržaj/newsletter/SEO/AI. Poredak uključuje ovisnosti; nije tvrdnja da su gotovi. FormaPoint-specifični tokovi dolaze iz njegova izvornika, bez nekontroliranog kopiranja implementacije.

## Provjera i povratak
Prije povezivanja provjeriti točan Vercel Git source/commit, zaseban development FormaPoint projekt, podržan API, autentifikaciju adaptera bez service-role ključa u pregledniku, minimalne ovlasti i odobrenje stvarnih mutacija. Zatim testirati tenant granice, iznose i zaključane cjenike, webhook potpise, duplikate, opoziv pristupa, isključeni modul te izostanak automatskog slanja/naplate. Audit svakog pristupa i konfiguracija tajni samo na poslužitelju.

Dosad nije bilo promjena izvornog FormaPointa ni sinkronizacije, pa nema produkcijskih podataka za vraćanje. Budući rollback: isključiti adapter/modul, zaustaviti worker i opozvati njegov token, uz očuvanje izvornog sustava. Stara administracija ostaje dostupna dok korisnik ne odobri provjeren prijelaz.


## Read-only adapter — objavljen na izričit zahtjev korisnika 1.12.2026., čeka source prijavu
Korisnik je zatražio „poveži forma point” i odabrao AdmiNova račun **admin@formapoint.online** za novi projekt. Ovo izričito mijenja raniji redoslijed; faze 3–10 nisu time proglašene završenima. Nije promijenjen izvorni FormaPoint ni njegova baza. Pripremljen je zaseban AdmiNova adapter za čitanje preko postojećeg Supabase Auth/PostgREST RLS-a, uz provjeru FormaPoint ADMIN uloge na svakom čitanju. Nema service-role ključa, dijeljenja korisnika, promjene narudžbi/cijena/naplate ili poziva poslovnih RPC/Edge mutacija.

### Priprema projekta i objava
1. U **AdmiNova** Supabase projektu kao postgres pokrenuti cijeli docs/sql/supabase-formapoint-setup.sql. Bundle atomarno provjerava 0001–0006 i dodaje 0007, pa stvara zasebnu organizaciju/projekt FormaPoint i članstvo odabranog potvrđenog AdmiNova Auth računa. Ako taj račun ne postoji/potvrđen je ili je blokiran, skripta odbija bootstrap i ne izmišlja identitet. FormaPoint račun iste e-mail adrese nije automatski AdmiNova račun. Ako je potrebno, vlasnik ga najprije kreira/potvrdi u AdmiNova Auth dashboardu; ovaj SQL ne stvara Auth korisnika i ne šalje pozivnice.
2. Pokrenuti docs/sql/verify-supabase-formapoint.sql; svi stupci true potvrđuju pripremu, **ne uspješnu prijavu u FormaPoint**. Projektni ID: cba6b7cd-5090-4576-9f4e-0400c388c6da. Skripta ne promovira druge račune ni članstva drugih projekata. Regeneriranje: npm run db:export-formapoint.
3. Objaviti AdmiNova commit nakon SQL pripreme. U AdmiNovi se prijaviti kao admin@formapoint.online, otvoriti projekt FormaPoint → Otvori FormaPoint. U zaseban obrazac upisati postojeće FormaPoint administratorske podatke. Lozinka se šalje samo HTTPS-om i ne sprema se. To nije SSO; AdmiNova lozinka/UID nisu automatski FormaPoint lozinka/UID.
4. Pozitivan dohvat stvarnih podataka i korisnikova source prijava još trebaju potvrdu. Do tada sustav se ne predstavlja kao povezan samo zato što je projekt konfiguriran.

### Opseg čitanja i granice
Prikazi: usluge, kategorije, paketi, narudžbe, ponude, plaćanja, kuponi, korisnička imena, zahtjevi podrške, sažeti kontaktni upiti, stranice, portfolio, newsletter kampanje, SEO stranice i audit. Učitava se 25 zapisa po stranici, najviše prvih 10025, s eksplicitnim stupcima. Centi ostaju cijeli brojevi označeni kao centi. Privatne postavke, provider događaji/tajne, sadržaj HTML-a, service-role, proizvoljne tablice, RPC i poslovne mutacije nisu izloženi. Već prisutne funkcionalnosti iz prethodnog inventara koje nemaju ovaj read-only prikaz ostaju u izvornom FormaPointu; inventar nije tvrdnja o potpunoj migraciji administracije.

Izvor je vezan na https://heseilggogbtmqeuwlku.supabase.co i javni publishable/anon config iz pregledanog repozitorija. Klijent odbija service-role ključ i drugi origin. RLS izvornika i ADMIN provjera potrebni su čak za javni katalog. Izvorna javna konfiguracija ne daje pristup privatnim podatcima bez odgovarajuće korisničke prijave. Konfiguracija drugog izvora zahtijeva zaseban pregled koda/povezivanja, ne korisnički URL iz requesta.

Sesija povezivanja koristi HttpOnly/Secure/__Host/SameSite=Lax cookie s provider JWT-om; token se ne vraća u JSON/React props/localStorage i ne sprema se u DB. U privatnoj tablici čuva se samo SHA-256 hash tokena, lokalni korisnik/projekt/session_id, potvrđeni remote UID, istek i opoziv. Novi AdmiNova login s drugim session_id ne može preuzeti staru vezu, čak ni u istom pregledniku. Refresh izvornika nije implementiran; sesija traje najviše sat vremena i po isteku traži novu FormaPoint prijavu. FormaPoint MFA AAL1 račun je odbijen; challenge za takav source račun još nije implementiran i MFA se ne zaobilazi.

Svaki pristup traži aktivan projekt u adapter načinu, eksplicitnu read_only source integraciju, uključen modul i lokalne project.read/project.manage ovlasti. Registry izolira korisnike/projekte/sesije; source Auth i ADMIN provjera ponavljaju se na svakom čitanju, uz završnu ponovnu provjeru lokalnih ovlasti i opoziva. Audit bilježi connect/disconnect/verify te početak/uspjeh/neuspjeh dohvata bez lozinke, JWT-a ili poslovnog payload-a. Neuspjeli neidentificirani source login pokušaji još nemaju trajan poseban događaj; provider rate limiting i dalje vrijedi.

Prekid veze prvo opoziva lokalni registry i briše cookie, zatim pokušava source local logout novostvorene povezničke sesije. Neuspjeh providera prikazuje se kao nepotvrđena provider odjava. Odjava iz AdmiNove onemogućuje ponovnu uporabu veze kroz promijenjeni/opozvani lokalni session_id, ali sama ne poziva source logout; njegova sesija najkasnije istječe prema provider JWT-u. Podatci nisu kopirani u AdmiNova bazu. Rollback je isključiti modul/integraciju, čime prestaju UI/API pristupi bez promjene izvornog FormaPointa.

### Mreža i status provjera
Cloud pristup source hostu trenutno je blokiran CONNECT 403. U nacrt mrežnih postavki dodan je samo heseilggogbtmqeuwlku.supabase.co, uz očuvane postojeće domene. Spremanje nacrta ne znači da je promjena primijenjena; treba je spremiti/primijeniti kroz postavke okruženja i potvrditi novom vezom. To ograničava agentovu provjeru iz ovog clouda; Vercel ima svoje zasebne izlazne postavke. Stvarni source administratorski podaci nisu dostupni agentu i nisu traženi u chatu. Bez mrežnog pristupa/prijave nije potvrđen pozitivan produkcijski source dohvat.

Lokalne provjere i browser rezultat bilježe se u DEVELOPMENT_PROGRESS.md. Provider HTTP testovi koriste jasno sintetički transport, ne lažne produkcijske podatke; PostgreSQL testovi provjeravaju stvarne role/RLS i bootstrap u rollback transakciji. Lokalni browser prikazuje obrazac i negativne zaštite bez slanja FormaPoint lozinke ili pristupa stvarnim narudžbama.


### Potvrđena objava koda
Nakon korisničke potvrde izvršenja uputa za potvrđeni lokalni račun i SQL, c762765 je prenesen na main i adapter ruta dostupna je na Vercelu. Neautenticirani/cross-origin/neispravan ID zahtjevi odbijeni su s 401/403/400, a DB health je ready. Vlasnikov Auth račun nije među agentovim sintetičkim testnim računima. Pozitivan vlasnikov pristup projektu i source login/read treba potvrditi korisnik kroz stvarnu aplikaciju; nisu testirani tajnim vjerodajnicama niti zaobiđenom autorizacijom. Cloud source host nije u primijenjenoj allowlisti, dok je nacrt spremljen. Zasebna Vercel mreža nije time provjerena niti proglašena blokiranom.
