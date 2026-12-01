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
