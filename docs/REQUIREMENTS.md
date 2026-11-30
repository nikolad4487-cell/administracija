> Aktualni naziv projekta je **AdmiNova** (prema naknadnoj korisničkoj uputi). Ispod je sačuvan izvorni zahtjev.

# ADMINPOINT 360 – CENTRALIZIRANI ADMINISTRATIVNO-POSLOVNI SUSTAV

Želim da od početka izradiš potpuno novu, zasebnu, modernu, profesionalnu i sveobuhvatnu web-aplikaciju za administraciju poslovanja pod nazivom **AdminPoint 360**.

Aplikacija treba objediniti najbolje funkcionalnosti i koncepte sljedećih open-source poslovnih sustava:

- Dolibarr ERP & CRM: https://github.com/Dolibarr/dolibarr
- EspoCRM: https://github.com/espocrm/espocrm
- ERPNext: https://github.com/frappe/erpnext

Prouči njihove funkcionalnosti, dokumentaciju, organizaciju modula i poslovne procese. Koristi ih kao inspiraciju za razvoj vlastitog sustava. Nemoj nekontrolirano kopirati ili spajati njihov izvorni kod. Poštuj licence svih korištenih komponenti.

AdminPoint 360 treba biti kombinacija sljedećih sustava:

- ERP – upravljanje poslovanjem.
- CRM – upravljanje odnosima s klijentima.
- HRM – upravljanje ljudskim resursima.
- DMS – upravljanje dokumentacijom.
- Projektno upravljanje.
- Poslovna administracija.
- Financijsko upravljanje.
- Upravljanje poslovnom e-poštom.
- Korisnička podrška.
- Automatizacija poslovnih procesa.
- Centralizirana administracija vanjskih aplikacija.

# OBAVEZNE UPUTE O REDOSLIJEDU RAZVOJA

Ovo je potpuno novi projekt, a ne nadogradnja postojećeg FormaPoint projekta.

AdminPoint 360 mora imati vlastiti GitHub repozitorij, vlastitu bazu podataka, vlastitu autentifikaciju i neovisnu infrastrukturu.

Prvo izradi AdminPoint 360 kao potpuno samostalnu i funkcionalnu aplikaciju koja može raditi bez FormaPointa ili bilo koje druge vanjske aplikacije.

Tek nakon završetka razvoja osnovne aplikacije, implementacije svih predviđenih modula i sigurnosnog testiranja smiješ započeti integraciju FormaPointa.

Do posljednjih faza razvoja nemoj mijenjati postojeći FormaPoint projekt, njegovu bazu podataka, autentifikaciju, domene ili poslovnu logiku.

Nemoj povezivati SkoleHR niti druge postojeće aplikacije.

Radi strogo prema definiranim fazama. Nemoj istovremeno pokušavati implementirati sve funkcionalnosti.

Nakon svake faze:

- Provjeri implementirane funkcionalnosti.
- Pokreni automatske testove.
- Provjeri sigurnost.
- Ispravi otkrivene pogreške.
- Provjeri kompatibilnost s prethodnim fazama.
- Ažuriraj dokumentaciju.
- Evidentiraj izvršene zadatke.
- Kreiraj zaseban Git commit.
- Nastavi na sljedeću fazu tek kada prethodna zadovoljava definirane kriterije.

Ako naiđeš na prepreku koja zahtijeva vanjske pristupne podatke, plaćenu uslugu ili moje odobrenje, dokumentiraj je. Nemoj izmišljati podatke ili prikazivati nefunkcionalne mogućnosti kao završene.

# FAZA 1 – KREIRANJE NOVOG PROJEKTA

Kreiraj potpuno novu aplikaciju AdminPoint 360.

Predložena tehnološka infrastruktura:

- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Lucide Icons
- Supabase
- PostgreSQL
- Supabase Auth
- Supabase Storage
- Recharts
- TanStack Table
- React Hook Form
- Zod
- GitHub
- Vercel

Koristi aktualne, stabilne i međusobno kompatibilne verzije tehnologija.

Prioritet daj besplatnim i open-source rješenjima. Nemoj uvoditi obvezne plaćene servise.

Pripremi:

- Organiziranu strukturu projekta.
- Modularnu arhitekturu.
- Razvojno okruženje.
- Produkcijsko okruženje.
- Konfiguraciju varijabli okruženja.
- Odvojene konfiguracije za razvoj i produkciju.
- API infrastrukturu.
- Sustav migracija baze podataka.
- Sustav evidentiranja pogrešaka.
- Automatsko testiranje.
- README.md.
- Primjer .env.example bez stvarnih tajnih ključeva.

Kreiraj i redovito ažuriraj sljedeće dokumente:

- ROADMAP.md
- DEVELOPMENT_PROGRESS.md
- ARCHITECTURE.md
- DATABASE.md
- SECURITY.md
- INTEGRATIONS.md
- MODULES.md
- CHANGELOG.md
- DEPLOYMENT.md

Dokument DEVELOPMENT_PROGRESS.md mora sadržavati popis svih faza i stvarni status svake funkcionalnosti: nije započeto, u izradi, implementirano, testirano ili blokirano.

Koristi te dokumente za nastavak razvoja u budućim Codex sesijama kako se ne bi izgubio kontekst projekta.

# FAZA 2 – CENTRALIZIRANA ARHITEKTURA I BAZA PODATAKA

AdminPoint 360 mora biti modularna multi-tenant aplikacija.

To znači da jedna aplikacija mora moći upravljati većim brojem međusobno neovisnih organizacija, poduzeća, web-stranica i vanjskih aplikacija.

Podrži dva načina korištenja:

1. Samostalna poslovna administracija bez povezane vanjske aplikacije.
2. Administracija vanjske aplikacije povezane putem API-ja ili odgovarajućeg integracijskog adaptera.

Svaka organizacija može imati jedan ili više projekata.

Svaki projekt mora imati:

- Jedinstveni identifikator.
- Naziv.
- Opis.
- Vrstu poslovanja.
- Vlastitu domenu ili poddomenu.
- Vlastiti logotip.
- Vlastite boje i vizualni identitet.
- Vlastite korisnike.
- Vlastite zaposlenike.
- Vlastite klijente.
- Vlastite dokumente.
- Vlastite financijske podatke.
- Vlastite postavke.
- Vlastite module.
- Vlastite korisničke uloge i ovlasti.
- Vlastite integracije.
- Vlastite predloške.
- Vlastitu valutu.
- Vlastiti jezik.
- Vlastitu vremensku zonu.

Podaci različitih organizacija i projekata moraju biti strogo odvojeni.

Kreiraj temeljnu strukturu baze podataka za:

- Organizacije.
- Projekte.
- Domene.
- Korisnike i profile.
- Članstva.
- Uloge.
- Ovlasti.
- Module.
- Aktivirane module.
- Postavke.
- Integracije.
- Obavijesti.
- Revizijske zapise.
- Sigurnosne događaje.
- Automatizirane procese.

Za sve poslovne podatke koristi odgovarajuće identifikatore organizacije i projekta.

Implementiraj PostgreSQL Row Level Security politike, poslužiteljsku provjeru ovlasti i zaštitu datoteka.

Nemoj vjerovati identifikatoru projekta koji je korisnik sam poslao. Identitet projekta, članstvo i ovlasti uvijek provjeravaj na poslužiteljskoj strani.

## Upravljanje domenama

Omogući povezivanje više različitih domena i poddomena s istom aplikacijom.

Aplikacija mora prema verificiranoj domeni i ovlastima prijavljenog korisnika prepoznati kojem projektu korisnik pristupa.

Podrži:

- Dodavanje prilagođenih domena.
- Verifikaciju vlasništva nad domenom.
- Aktivaciju i deaktivaciju domene.
- Prilagođeni izgled stranice za prijavu.
- Sigurnu autentifikaciju na različitim domenama.
- Preusmjeravanja.
- Provjeru statusa domene.
- Dokumentirane DNS upute.

Nepoznate i neverificirane domene ne smiju automatski omogućiti pristup podacima.

Nemoj pretpostaviti da se autentifikacijski kolačići mogu dijeliti između nepovezanih domena. Implementiraj siguran način prijave prilagođen arhitekturi različitih domena.

# FAZA 3 – AUTENTIFIKACIJA I KORISNIČKO SUČELJE

Implementiraj samostalni sustav autentifikacije za AdminPoint 360.

Funkcionalnosti:

- Prijava korisnika.
- Registracija prema pravilima sustava.
- Potvrda e-mail adrese.
- Zaboravljena lozinka.
- Promjena lozinke.
- Dvofaktorska autentifikacija gdje je podržana.
- Pozivanje zaposlenika.
- Upravljanje sesijama.
- Odjava sa svih uređaja.
- Blokiranje korisničkih računa.
- Evidencija prijava.
- Korisnički profil.
- Upravljanje članstvima u organizacijama i projektima.

Glavni administrator mora biti kreiran sigurnim, kontroliranim postupkom, a ne običnom javnom registracijom.

## Dizajn aplikacije

Izradi moderno, profesionalno korisničko sučelje na razini suvremenih poslovnih SaaS aplikacija.

Dizajn treba biti inspiriran kvalitetnim poslovnim aplikacijama poput Odoo, ERPNext, EspoCRM, Microsoft 365, Linear i Notion.

Implementiraj:

- Sklopivi bočni navigacijski izbornik.
- Gornju navigacijsku traku.
- Globalnu tražilicu.
- Odabir organizacije i projekta.
- Centar za obavijesti.
- Korisnički izbornik.
- Prilagodljive nadzorne ploče.
- Moderne tablice.
- Napredno filtriranje.
- Sortiranje i straničenje.
- Masovno označavanje zapisa.
- Kanban prikaze.
- Grafikone.
- Kalendar.
- Dijaloške prozore.
- Brze akcije.
- Svijetli način rada.
- Tamni način rada.
- Automatsko prepoznavanje teme uređaja.
- Responzivni prikaz za računala, tablete i mobitele.
- Pristupačnost.
- Navigaciju tipkovnicom.
- Profesionalne animacije.
- Stanja učitavanja.
- Jasne poruke o pogreškama.
- Prazna stanja.
- Potvrde važnih radnji.

Nemoj izrađivati izgled običnog jednostavnog administratorskog predloška. Želim vizualno usklađenu, naprednu poslovnu aplikaciju.

# FAZA 4 – SUPERADMINISTRACIJA I MODULARNI SUSTAV

Izradi zasebno superadministratorsko sučelje za vlasnika cijele platforme AdminPoint 360.

Superadministrator mora moći:

- Kreirati organizacije.
- Kreirati nove projekte.
- Uređivati organizacije i projekte.
- Aktivirati i deaktivirati projekte.
- Arhivirati projekte.
- Dodavati domene.
- Dodjeljivati administratore.
- Upravljati korisnicima i članstvima.
- Upravljati dostupnim modulima.
- Upravljati integracijama.
- Pregledavati sigurnosne događaje.
- Pregledavati sistemske pogreške.
- Pregledavati revizijske zapise.
- Pratiti korištenje sustava.
- Upravljati globalnim postavkama.
- Pratiti zauzeće prostora za pohranu.
- Upravljati održavanjem sustava.
- Upravljati konfiguracijom sigurnosnih kopija.
- Prebacivati se između projekata uz provjeru ovlasti.

Pristup poslovnim podacima drugih organizacija mora biti strogo kontroliran i evidentiran, čak i za superadministratora.

## Upravljanje modulima

Kreiraj centralni registar modula, slično trgovini poslovnih aplikacija.

Svaki modul treba imati:

- Naziv.
- Opis.
- Ikonu.
- Kategoriju.
- Verziju.
- Status.
- Potrebne ovlasti.
- Ovisnosti o drugim modulima.
- Vlastite postavke.
- Informacije o dostupnim integracijama.

Superadministrator mora moći odabrati koje module pojedina organizacija ili projekt koristi.

Predvidi i gotove konfiguracije modula za različite vrste poslovanja:

- Opća poslovna administracija.
- Administracija web-aplikacije.
- Uslužna djelatnost.
- Trgovina.
- Interno uredsko poslovanje.
- Korisnička podrška.
- Upravljanje zaposlenicima.
- Prilagođena konfiguracija.

Isključeni moduli ne smiju:

- Biti vidljivi u navigaciji.
- Biti prikazani na nadzornoj ploči.
- Biti dostupni preko URL-a.
- Biti dostupni putem API-ja.
- Izvršavati automatizirane procese.
- Biti uključeni u globalnu tražilicu.

Isključivanje modula ne smije automatski obrisati njegove podatke.

Omogući naknadno ponovno uključivanje modula.

# FAZA 5 – CRM I POSLOVNA ADMINISTRACIJA

## Modul 1 – Nadzorna ploča

Implementiraj:

- Pregled poslovanja.
- Ključne poslovne pokazatelje.
- Pregled prihoda i rashoda.
- Broj klijenata.
- Aktivne narudžbe.
- Otvorene zadatke.
- Aktivne projekte.
- Nadolazeće sastanke.
- Rokove.
- Nedavne aktivnosti.
- Nepročitanu e-poštu.
- Neodgovorene korisničke zahtjeve.
- Dokumente koji čekaju odobrenje.
- Grafikone.
- Brze akcije.
- Prilagodljive informacijske kartice.

Nadzorna ploča mora prikazivati samo aktivirane module i podatke kojima korisnik ima pravo pristupa.

Omogući dodavanje, uklanjanje i promjenu rasporeda kartica.

## Modul 2 – CRM i upravljanje klijentima

Implementiraj:

- Fizičke osobe.
- Pravne osobe.
- Potencijalne klijente.
- Kontakte.
- Poslovne partnere.
- Adresare.
- OIB i poslovne identifikacijske podatke.
- Kontaktne podatke.
- Povijest komunikacije.
- Povijest narudžbi.
- Povijest plaćanja kada je financijski modul aktiviran.
- Interne bilješke.
- Dokumente klijenata.
- Kategorije i oznake.
- Prodajne prilike.
- Prodajne procese.
- Kanban prodajni prikaz.
- Segmentaciju klijenata.
- Dodjeljivanje odgovornih zaposlenika.
- Evidenciju sastanaka.
- Evidenciju telefonskih poziva.
- Uvoz i izvoz kontakata.
- Otkrivanje mogućih dvostrukih zapisa.
- Napredno pretraživanje.
- Vremensku crtu aktivnosti klijenta.

## Modul 3 – E-pošta

Izradi cjelovit modul za upravljanje poslovnom e-poštom.

Implementiraj:

- Povezivanje više e-mail računa.
- IMAP i SMTP.
- OAuth ili API povezivanje podržanih pružatelja usluga.
- Ulaznu poštu.
- Izlaznu poštu.
- Slanje poruka.
- Odgovaranje.
- Prosljeđivanje.
- Privitke.
- Skice.
- Arhivu.
- Otpad.
- Mape i oznake.
- Pretraživanje poruka.
- Predloške e-pošte.
- Potpise.
- Zakazano slanje poruka.
- Zajedničke poslovne sandučiće.
- Dodjeljivanje poruka zaposlenicima.
- Interne komentare.
- Evidenciju statusa odgovora.
- Označavanje prioriteta.
- Automatske odgovore.
- Povezivanje poruka s klijentima.
- Povezivanje poruka s projektima.
- Povezivanje poruka s narudžbama.
- Pretvaranje poruke u zadatak.
- Pretvaranje poruke u korisnički zahtjev.
- Evidenciju vremena odgovaranja.

Pripremi mogućnost povezivanja Gmaila, Outlooka, Zoho Maila i drugih pružatelja poslovne e-pošte.

Osiguraj šifriranu pohranu pristupnih podataka, zaštitu od zlonamjernog sadržaja u porukama i sigurno rukovanje privicima.

Sinkronizaciju, zakazano slanje i obradu e-pošte implementiraj pomoću odgovarajućih pozadinskih procesa.

Nemoj pretpostaviti da Vercel podržava trajne IMAP veze ili neograničene pozadinske procese. Predvidi odgovarajuće rješenje koje se može pokretati na zasebnom poslužitelju ako je potrebno.

## Modul 4 – Dokumentacija i digitalna arhiva

Implementiraj:

- Digitalnu arhivu.
- Mape i podmape.
- Ulazne dokumente.
- Izlazne dokumente.
- Interne dokumente.
- Klasifikaciju dokumenata.
- Kategorije.
- Oznake.
- Verzije dokumenata.
- Povijest promjena.
- Evidenciju pristupa.
- Pregled dokumenata.
- Preuzimanje.
- Dijeljenje uz kontrolu pristupa.
- Rokove isteka.
- Predloške dokumenata.
- Generiranje PDF dokumenata.
- Postupke odobravanja.
- Povezivanje dokumenata s klijentima.
- Povezivanje dokumenata s ugovorima.
- Povezivanje dokumenata s projektima.
- Pretraživanje prema metapodacima i sadržaju gdje je izvedivo.

Podrži PDF, DOCX, XLSX, PPTX, TXT, CSV, slike i druge sigurne vrste datoteka.

## Modul 5 – Urudžbeni zapisnik

Implementiraj internu evidenciju poslovne dokumentacije:

- Redni broj.
- Datum zaprimanja.
- Datum slanja.
- Broj predmeta.
- Pošiljatelj.
- Primatelj.
- Predmet dokumenta.
- Vrsta dokumenta.
- Odgovorna osoba.
- Status obrade.
- Rok rješavanja.
- Povezani dokumenti.
- Napomene.
- Arhiviranje predmeta.
- Izvoz zapisnika.

Ovaj modul nemoj predstavljati kao službeno usklađen sustav uredskog poslovanja javnih tijela bez zasebne provjere i implementacije primjenjivih propisa.

## Modul 6 – Ugovori

Implementiraj:

- Evidenciju ugovora.
- Predloške ugovora.
- Izradu ugovora.
- Brojeve ugovora.
- Ugovorne strane.
- Datum početka.
- Datum završetka.
- Vrijednost ugovora.
- Ugovorne obveze.
- Status ugovora.
- Privitke.
- Evidenciju potpisanih dokumenata.
- Podsjetnike prije isteka.
- Automatsko evidentiranje ponavljajućih obveza.
- Povijest izmjena.
- Arhivu ugovora.

Pripremi mogućnost budućeg povezivanja s pružateljima usluga elektroničkog potpisa.

# FAZA 6 – ERP, FINANCIJE I POSLOVANJE

## Modul 7 – Financije

Implementiraj:

- Prihode.
- Rashode.
- Uplate.
- Isplate.
- Transakcije.
- Potraživanja.
- Dugovanja.
- Financijske kategorije.
- Bankovne račune.
- Blagajničku evidenciju.
- Ponavljajuće troškove.
- Financijske planove.
- Proračune.
- Novčani tok.
- Naknade platnih sustava.
- Financijske pokazatelje.
- Evidenciju nenaplaćenih računa.
- Uvoz bankovnih izvoda.
- Usklađivanje transakcija.
- Financijske izvještaje.
- Izvoz podataka.

Za novčane izračune koristi precizne decimalne tipove podataka, a ne nepouzdane izračune brojevima s pomičnim zarezom.

## Modul 8 – Računi, ponude i predračuni

Implementiraj:

- Izradu računa.
- Izradu ponuda.
- Izradu predračuna.
- Avansne račune.
- Djelomična plaćanja.
- Ponavljajuće račune.
- Evidenciju plaćanja.
- Statuse računa.
- Porezne stope.
- Popuste.
- Numeriranje dokumenata.
- Rokove plaćanja.
- Prilagodljive predloške.
- Generiranje PDF-a.
- Slanje e-poštom.
- Podsjetnike za plaćanje.
- Storniranje i odobrenja.
- Evidenciju promjena.

Pripremi arhitekturu za hrvatsku fiskalizaciju, eRačune i druge zakonske zahtjeve.

Nemoj tvrditi da su računi zakonski usklađeni dok stvarne integracije i usklađenost nisu implementirane i provjerene.

## Modul 9 – Računovodstvo

Implementiraj zaseban napredni modul:

- Kontni plan.
- Glavnu knjigu.
- Knjiženja.
- Temeljnice.
- Dvojno knjigovodstvo.
- Knjigu ulaznih računa.
- Knjigu izlaznih računa.
- Obračunska razdoblja.
- Bilancu.
- Račun dobiti i gubitka.
- Bruto bilancu.
- Troškovna mjesta.
- Evidenciju dugotrajne imovine.
- Amortizaciju.
- Financijske izvještaje.

Financijska knjiženja moraju biti uravnotežena, provjerljiva i zaštićena revizijskim zapisima.

Zaključena računovodstvena razdoblja ne smiju se nekontrolirano mijenjati.

## Modul 10 – Proizvodi i usluge

Implementiraj:

- Katalog proizvoda.
- Katalog usluga.
- Kategorije.
- Cjenike.
- Varijante proizvoda.
- Jedinice mjere.
- Porezne stope.
- Popuste.
- Promocije.
- Slike.
- Opise.
- Aktivaciju i deaktivaciju.
- Povijest promjena cijena.
- Prilagođene cjenike za klijente.

## Modul 11 – Prodaja i narudžbe

Implementiraj:

- Evidenciju narudžbi.
- Kreiranje narudžbi.
- Statuse narudžbi.
- Prodajne dokumente.
- Prodajne procese.
- Ponude.
- Dostavnice.
- Otpremnice.
- Povrate.
- Reklamacije.
- Popuste.
- Evidenciju isporuke.
- Povezivanje s klijentima.
- Povezivanje s računima.
- Izvještaje o prodaji.

## Modul 12 – Nabava i dobavljači

Implementiraj:

- Dobavljače.
- Kontakte dobavljača.
- Zahtjeve za nabavu.
- Narudžbenice.
- Ponude dobavljača.
- Ulazne račune.
- Evidenciju nabavljenih proizvoda i usluga.
- Rokove isporuke.
- Evidenciju troškova.
- Odobravanje nabave.
- Povijest poslovanja s dobavljačima.
- Usporedbu ponuda.

## Modul 13 – Skladište

Implementiraj:

- Više skladišta.
- Lokacije unutar skladišta.
- Stanje zaliha.
- Ulaz robe.
- Izlaz robe.
- Prijenos robe.
- Inventuru.
- Minimalne količine.
- Upozorenja o nedostatku zaliha.
- Serijske brojeve.
- Brojeve serija.
- Barkodove.
- Povrate robe.
- Povijest kretanja zaliha.
- Skladišne izvještaje.

## Modul 14 – Proizvodnja

Kao opcionalni modul inspiriran ERPNextom implementiraj:

- Sastavnice proizvoda.
- Radne naloge.
- Planiranje proizvodnje.
- Evidenciju materijala.
- Utrošak resursa.
- Troškove proizvodnje.
- Praćenje proizvodnih procesa.
- Kontrolu kvalitete.
- Evidenciju gotovih proizvoda.

## Modul 15 – Imovina i oprema

Implementiraj:

- Evidenciju poslovne imovine.
- Evidenciju opreme.
- Inventarne brojeve.
- Lokacije opreme.
- Zaduženja zaposlenika.
- Jamstva.
- Rokove servisa.
- Održavanje.
- Povijest popravaka.
- Evidenciju rashodovanja.

# FAZA 7 – ZAPOSLENICI, ORGANIZACIJA I PROJEKTI

## Modul 16 – Zaposlenici i ljudski resursi

Implementiraj:

- Evidenciju zaposlenika.
- Evidenciju vanjskih suradnika.
- Odjele.
- Radna mjesta.
- Organizacijsku strukturu.
- Ugovore o radu.
- Studentske ugovore.
- Dokumentaciju zaposlenika.
- Radno vrijeme.
- Smjene.
- Prisutnost.
- Izostanke.
- Godišnje odmore.
- Zahtjeve za odsustvo.
- Postupke odobravanja.
- Evidenciju naknada.
- Evidenciju plaća.
- Evidenciju prekovremenih sati.
- Putne naloge.
- Troškove zaposlenika.
- Interne napomene.
- Izvještaje.

Obračun plaća prema hrvatskim propisima predvidi kao zaseban napredni modul koji zahtijeva provjerena zakonska pravila.

Zaštiti povjerljive osobne podatke i ograniči pristup ovlaštenim osobama.

## Modul 17 – Projekti

Implementiraj:

- Kreiranje projekata.
- Projektne timove.
- Ciljeve projekta.
- Statuse.
- Prioritete.
- Rokove.
- Planiranje resursa.
- Proračun projekta.
- Troškove projekta.
- Dokumentaciju projekta.
- Projektne aktivnosti.
- Evidenciju vremena.
- Praćenje napretka.
- Ganttove dijagrame.
- Kanban prikaze.
- Projektne izvještaje.

Razlikuj vanjski povezani projekt odnosno administracijsko okruženje od internog poslovnog projekta unutar organizacije.

## Modul 18 – Zadaci

Implementiraj:

- Zadatke.
- Podzadatke.
- Kontrolne liste.
- Dodjeljivanje zaposlenicima.
- Prioritete.
- Statuse.
- Rokove.
- Ponavljajuće zadatke.
- Ovisnosti između zadataka.
- Komentare.
- Privitke.
- Evidenciju utrošenog vremena.
- Podsjetnike.
- Kanban prikaz.
- Tablični prikaz.
- Osobne i zajedničke zadatke.
- Povijest aktivnosti.

## Modul 19 – Kalendar

Implementiraj:

- Dnevni prikaz.
- Tjedni prikaz.
- Mjesečni prikaz.
- Godišnji prikaz.
- Osobne kalendare.
- Zajedničke kalendare.
- Sastanke.
- Termine.
- Događaje.
- Rokove.
- Podsjetnike.
- Ponavljajuće događaje.
- Pozivanje sudionika.
- Povezivanje događaja s klijentima i zaposlenicima.
- ICS uvoz i izvoz.

Pripremi povezivanje s Google Calendarom, Outlook kalendarom i drugim pružateljima kalendarskih usluga.

## Modul 20 – Interne komunikacije

Implementiraj:

- Interne poruke.
- Razgovore između zaposlenika.
- Grupne razgovore.
- Kanale prema odjelima.
- Interne obavijesti.
- Oznake pročitanih poruka.
- Privitke.
- Pretraživanje komunikacije.
- Obavijesti u stvarnom vremenu gdje je izvedivo.

# FAZA 8 – KORISNIČKA PODRŠKA I PORTALI

## Modul 21 – Help Desk

Implementiraj:

- Korisničke zahtjeve (ticketing).
- Upite.
- Reklamacije.
- Kategorije zahtjeva.
- Prioritete.
- Statuse.
- Dodjeljivanje zaposlenicima.
- Odjele korisničke podrške.
- Interne bilješke.
- Predloške odgovora.
- Povijest komunikacije.
- Privitke.
- Rokove odgovaranja.
- SLA pravila.
- Eskalaciju zahtjeva.
- Automatske obavijesti.
- Ocjenjivanje korisničke podrške.
- Pretvaranje e-pošte u zahtjev.
- Statistiku podrške.

## Modul 22 – Baza znanja

Implementiraj:

- Interne upute.
- Poslovne procedure.
- Članke.
- Kategorije.
- Često postavljana pitanja.
- Pretraživanje.
- Verzije članaka.
- Povijest promjena.
- Interne i javne članke.
- Ovlasti za pristup.
- Postupke odobravanja sadržaja.

## Modul 23 – Korisnički portal

Svaka organizacija mora imati mogućnost uključivanja vlastitog korisničkog portala.

Klijenti mogu:

- Upravljati vlastitim profilom.
- Pregledavati vlastite narudžbe.
- Pregledavati račune i ponude.
- Preuzimati dokumente.
- Pregledavati uplate.
- Slati upite.
- Pratiti status zahtjeva.
- Razmjenjivati dokumente.
- Komunicirati s korisničkom podrškom.
- Pregledavati obavijesti.
- Podnositi zahtjeve.

Klijenti nikada ne smiju imati pristup internim podacima organizacije.

## Modul 24 – Portal zaposlenika

Implementiraj:

- Osobni profil.
- Pregled smjena.
- Evidenciju radnog vremena.
- Pregled zadataka.
- Zahtjeve za godišnji odmor.
- Zahtjeve za odsustvo.
- Pristup vlastitim dokumentima.
- Interne obavijesti.
- Pregled vlastitih poslovnih aktivnosti.

# FAZA 9 – AUTOMATIZACIJA, IZVJEŠTAJI I NAPREDNE FUNKCIONALNOSTI

## Modul 25 – Automatizacija poslovnih procesa

Izradi vizualni sustav automatizacije bez potrebe za programiranjem.

Koristi princip:

OKIDAČ → UVJET → RADNJA

Primjeri:

- Novi klijent → kreiraj zadatak.
- Nova narudžba → obavijesti administratora.
- Nova uplata → ažuriraj status računa.
- Nova e-mail poruka → kreiraj korisnički zahtjev.
- Istek ugovora → pošalji podsjetnik.
- Propušteni rok → obavijesti voditelja.
- Novi zaposlenik → kreiraj početnu kontrolnu listu.
- Novi dokument → pokreni postupak odobravanja.
- Nedostatak zaliha → kreiraj upozorenje.
- Neplaćeni račun → pripremi podsjetnik za plaćanje.

Implementiraj:

- Više okidača.
- Više uvjeta.
- Više radnji.
- Zakazane procese.
- Ponavljajuće procese.
- Povijest izvršavanja.
- Evidenciju pogrešaka.
- Ponovno izvršavanje nakon pogreške.
- Zaštitu od beskonačnih petlji.
- Zaštitu od dvostrukog izvršavanja.
- Testni način rada.
- Aktiviranje i deaktiviranje pravila.

Automatizacije koje šalju vanjske poruke ili mijenjaju financijske podatke moraju zahtijevati odgovarajuće ovlasti i jasnu konfiguraciju prije aktivacije.

## Modul 26 – Izvještaji i analitika

Implementiraj izvještaje za sve aktivne module:

- Financije.
- Računovodstvo.
- Prihode i rashode.
- Prodaju.
- Nabavu.
- Klijente.
- Narudžbe.
- Zaposlenike.
- Radno vrijeme.
- Projekte.
- Zadatke.
- Korisničku podršku.
- E-poštu.
- Skladište.
- Proizvodnju.
- Dokumentaciju.

Omogući:

- Prilagodljive izvještaje.
- Grafikone.
- Tablične prikaze.
- Filtriranje prema razdobljima.
- Usporedbu razdoblja.
- Spremanje konfiguracija izvještaja.
- Izvoz u PDF.
- Izvoz u Excel.
- Izvoz u CSV.
- Zakazano generiranje izvještaja.
- Slanje izvještaja ovlaštenim primateljima.

## Modul 27 – Centar za obavijesti

Implementiraj:

- Obavijesti unutar aplikacije.
- Obavijesti e-poštom.
- Sistemske obavijesti.
- Podsjetnike.
- Oznake pročitanih i nepročitanih obavijesti.
- Povijest obavijesti.
- Kategorije.
- Prioritete.
- Korisničke postavke obavijesti.

## Modul 28 – Prilagođena polja i poslovni procesi

Implementiraj mogućnost da administrator bez programiranja kreira:

- Prilagođena polja.
- Prilagođene obrasce.
- Prilagođene statuse.
- Prilagođene kategorije.
- Prilagođene oznake.
- Prilagođene postupke odobravanja.
- Prilagođene prikaze tablica.
- Prilagođene nadzorne ploče.
- Prilagođene predloške.
- Prilagođene izvještaje.
- Prilagođene vrste poslovnih zapisa.

Sve prilagodbe moraju poštivati sigurnosne politike, izolaciju podataka i korisničke ovlasti.

## Modul 29 – Integracije

Izradi centralni sustav integracija.

Omogući:

- Povezivanje vanjskih aplikacija.
- REST API.
- Webhookove.
- API ključeve.
- Ograničene API ovlasti.
- Verzioniranje API-ja.
- Evidenciju API zahtjeva.
- Testiranje povezanosti.
- Sigurnu pohranu vjerodajnica.
- Rotaciju API ključeva.
- Evidenciju sinkronizacije.
- Obradu pogrešaka.
- Ponovne pokušaje sinkronizacije.
- Uvoz i izvoz podataka.
- Zasebne integracijske adaptere.

Pripremi arhitekturu za povezivanje s:

- Webshopovima.
- Platnim sustavima.
- Poslovnom e-poštom.
- Kalendarima.
- Računovodstvenim programima.
- Servisima za elektroničke potpise.
- Vanjskim bazama podataka.
- Drugim poslovnim aplikacijama.

Nemoj aktivirati stvarne vanjske integracije bez odgovarajuće konfiguracije i pristupnih podataka.

## Modul 30 – Korisnici, uloge i ovlasti

Implementiraj napredan RBAC sustav.

Predvidi sljedeće uloge:

- Superadministrator platforme.
- Vlasnik organizacije.
- Administrator organizacije.
- Administrator projekta.
- Voditelj.
- Zaposlenik.
- Administrator e-pošte.
- Financijski administrator.
- Računovođa.
- Administrator dokumentacije.
- Voditelj projekata.
- Korisnička podrška.
- Skladištar.
- Klijent.
- Vanjski suradnik.
- Korisnički definirane uloge.

Za svaki modul omogući zasebne ovlasti za:

- Pregled.
- Kreiranje.
- Uređivanje.
- Brisanje.
- Arhiviranje.
- Odobravanje.
- Dijeljenje.
- Uvoz.
- Izvoz.
- Administraciju.

Ovlasti moraju biti provedene u korisničkom sučelju, API-ju i bazi podataka.

# ORGANIZACIJA NAVIGACIJE

Organiziraj bočni navigacijski izbornik u sljedeće kategorije:

**GLAVNO**

- Nadzorna ploča
- Kalendar
- Obavijesti
- Moji zadaci

**CRM I PRODAJA**

- Klijenti
- Kontakti
- Potencijalni klijenti
- Prodajne prilike
- Narudžbe
- Prodaja
- Proizvodi i usluge
- Cjenici

**POSLOVNA ADMINISTRACIJA**

- E-pošta
- Dokumentacija
- Digitalna arhiva
- Urudžbeni zapisnik
- Ugovori
- Poslovni partneri
- Predlošci

**FINANCIJE**

- Financijski pregled
- Prihodi i rashodi
- Transakcije
- Računi
- Ponude
- Predračuni
- Potraživanja
- Dugovanja
- Blagajna
- Računovodstvo
- Proračuni

**NABAVA I LOGISTIKA**

- Dobavljači
- Nabava
- Narudžbenice
- Skladišta
- Zalihe
- Inventura
- Proizvodnja
- Imovina i oprema

**ORGANIZACIJA**

- Zaposlenici
- Odjeli
- Radno vrijeme
- Smjene
- Godišnji odmori
- Projekti
- Zadaci
- Interne komunikacije

**KORISNIČKA PODRŠKA**

- Korisnički zahtjevi
- Reklamacije
- Baza znanja
- Korisnički portal
- Portal zaposlenika

**ANALITIKA**

- Izvještaji
- Poslovni pokazatelji
- Statistika
- Prilagođeni izvještaji

**UPRAVLJANJE**

- Automatizacija
- Korisnici
- Uloge i ovlasti
- Moduli
- Integracije
- Prilagođena polja
- Revizijski zapisi
- Sigurnost
- Postavke

**SUPERADMINISTRACIJA**

- Organizacije
- Projekti
- Domene
- Globalni korisnici
- Dostupni moduli
- Sistemske integracije
- Sistemski zapisi
- Održavanje
- Globalne postavke

Navigaciju automatski prilagođavaj aktiviranim modulima i ovlastima korisnika.

Omogući pretraživanje navigacije, označavanje omiljenih modula i brzi pristup često korištenim funkcionalnostima.

# FAZA 10 – SIGURNOST, LOKALIZACIJA I TESTIRANJE

## Sigurnost

Implementiraj:

- Row Level Security.
- Strogu izolaciju organizacija i projekata.
- Sigurne API rute.
- Validaciju ulaznih podataka.
- Zaštitu od SQL injection napada.
- Zaštitu od XSS napada.
- Zaštitu od CSRF napada gdje je primjenjiva.
- Zaštitu od neovlaštenog pristupa objektima.
- Ograničavanje broja zahtjeva.
- Sigurno upravljanje sesijama.
- Šifriranje osjetljivih vjerodajnica.
- Sigurnu pohranu dokumenata.
- Privatne spremnike datoteka.
- Vremenski ograničene poveznice za preuzimanje.
- Provjeru vrste i veličine datoteka.
- Revizijske zapise.
- Evidenciju sigurnosnih događaja.
- Sigurnosne kopije.
- Postupak obnove podataka.
- Funkcionalnosti za ostvarivanje prava ispitanika prema GDPR-u.
- Pravila zadržavanja podataka.

Nikada nemoj izlagati tajne ključeve ili administratorske pristupne podatke u korisničkom sučelju, GitHub repozitoriju ili sistemskim zapisima.

## Lokalizacija

Primarni jezik cijele aplikacije mora biti hrvatski.

Koristi:

- Hrvatski jezik u svim izbornicima.
- Hrvatske nazive modula.
- Hrvatske poruke o pogreškama.
- Hrvatske obavijesti.
- Hrvatske predloške dokumenata.
- Format datuma DD.MM.GGGG.
- 24-satni format vremena.
- EUR kao zadanu valutu.
- Vremensku zonu Europe/Zagreb.
- Hrvatski format decimalnih brojeva.

Pripremi podršku za engleski i druge jezike u budućnosti.

## Testiranje samostalne aplikacije

Prije integracije bilo koje vanjske aplikacije provjeri:

- Autentifikaciju.
- Registraciju.
- Upravljanje korisnicima.
- Upravljanje organizacijama.
- Kreiranje projekata.
- Izolaciju podataka.
- Aktivaciju i deaktivaciju modula.
- Sve korisničke ovlasti.
- Kreiranje, uređivanje, pregled i brisanje poslovnih zapisa.
- Generiranje dokumenata.
- Uvoz i izvoz.
- Financijske izračune.
- Automatizaciju.
- Izvještaje.
- Responzivni dizajn.
- Sigurnost API-ja.
- Sigurnost datoteka.
- Performanse.
- Kompatibilnost modula.
- Proces sigurnosnog kopiranja i obnove.

Koristi najmanje dvije testne organizacije s različitim aktiviranim modulima i sintetičkim podacima.

Posebno testiraj pokušaje pristupa podacima druge organizacije.

Nemoj koristiti stvarne podatke FormaPointa tijekom ovih testova.

Testne podatke drži odvojene od produkcijskih podataka.

AdminPoint 360 u ovoj fazi mora biti potpuno funkcionalna samostalna poslovna aplikacija za sve implementirane module.

# FAZA 11 – INTEGRACIJA POSTOJEĆEG FORMAPOINT SUSTAVA

OVU FAZU ZAPOČNI TEK NAKON ŠTO JE SAMOSTALNA APLIKACIJA ADMINPOINT 360 IZRAĐENA, IMPLEMENTIRANA I TESTIRANA.

Sada poveži postojeći projekt FormaPoint s novom aplikacijom AdminPoint 360.

FormaPoint i AdminPoint 360 moraju ostati dva zasebna projekta.

Prvo analiziraj postojeći FormaPoint GitHub repozitorij kojem ću ti omogućiti pristup.

Detaljno analiziraj:

- Postojeću arhitekturu.
- Izvorni kod.
- Administratorsko sučelje.
- Sve postojeće administratorske funkcionalnosti.
- Bazu podataka.
- Autentifikaciju.
- API-je.
- Korisnički portal.
- Narudžbe.
- Usluge.
- Cjenike.
- Popuste.
- Plaćanja.
- Izračune naknada.
- Poslovnu logiku.
- Obavijesti.
- Dokumente.
- Integracije.
- Postavke.

Kreiraj zaseban dokument FORMAPOINT_INTEGRATION.md koji sadržava:

- Popis svih postojećih funkcionalnosti.
- Popis postojećih administratorskih stranica.
- Popis relevantnih API-ja.
- Popis relevantnih tablica baze podataka.
- Način integracije svake funkcionalnosti.
- Potrebne promjene.
- Potencijalne rizike.
- Plan testiranja.
- Plan povratka na prethodno stanje.

Za svaku postojeću funkcionalnost FormaPointa evidentiraj odgovarajuću funkcionalnost unutar AdminPointa 360.

Nijedna postojeća funkcionalnost ne smije biti zaboravljena samo zato što nije izričito navedena u ovom promptu.

## Obavezno očuvanje FormaPointa

Zadrži:

- Sve postojeće korisnike.
- Sve postojeće narudžbe.
- Sve postojeće usluge.
- Sve postojeće cijene.
- Sve postojeće popuste.
- Sve postojeće dokumente.
- Sve postojeće podatke.
- Sve postojeće metode plaćanja.
- Sva postojeća pravila plaćanja.
- Sve postojeće izračune naknada.
- Svu postojeću poslovnu logiku.
- Sve postojeće integracije.
- Postojeću javnu web-stranicu.
- Postojeći korisnički portal.
- Postojeće korisničke račune.
- Sve ostale postojeće funkcionalnosti.

Nemoj mijenjati način rada postojeće web-stranice FormaPointa za kupce.

## Način povezivanja FormaPointa

Kreiraj poseban integracijski adapter za FormaPoint unutar AdminPointa 360.

FormaPoint mora zadržati vlastitu bazu podataka za svoje postojeće poslovne podatke.

AdminPoint 360 mora imati vlastitu bazu podataka za:

- Organizacije.
- Projekte.
- Administracijske korisnike.
- Ovlasti.
- Module.
- Postavke.
- Dodatne poslovne funkcionalnosti.
- Integracije.
- Revizijske zapise.

Poveži aplikacije putem sigurnog API-ja.

Za svaku vrstu podataka definiraj koji je sustav glavni i odgovoran za njihovo ažuriranje.

Nemoj nepotrebno duplicirati podatke.

Ako je potrebna sinkronizacija, implementiraj kontrolirano ažuriranje, zaštitu od dvostrukih zapisa, obradu pogrešaka i evidenciju sinkronizacije.

Nemoj omogućavati neograničen pristup FormaPoint bazi podataka iz AdminPointa 360.

Ako FormaPoint nema potrebne API-je, predloži minimalne i kompatibilne nadogradnje postojećeg projekta te ih implementiraj u zasebnoj razvojnoj grani.

Nemoj nekontrolirano migrirati postojeće korisnike ili lozinke u novu autentifikacijsku infrastrukturu.

## Administracija FormaPointa

Unutar AdminPointa 360 kreiraj prvi stvarni povezani projekt pod nazivom FormaPoint.

Aktiviraj sve postojeće administratorske funkcionalnosti FormaPointa i dodatne module koji odgovaraju njegovu poslovanju.

Predvidi:

- Upravljanje korisnicima.
- Upravljanje klijentima.
- Upravljanje uslugama.
- Upravljanje cjenikom.
- Upravljanje narudžbama.
- Upravljanje plaćanjima.
- Upravljanje popustima.
- Upravljanje dokumentima.
- Upravljanje e-poštom.
- Upravljanje korisničkim upitima.
- Upravljanje financijama.
- Upravljanje projektima.
- Upravljanje zadacima.
- Izvještaje.
- Automatizaciju.
- Poslovnu administraciju.

Ovaj popis nije ograničenje. Obavezno dodaj i sve ostale funkcionalnosti koje otkriješ analizom postojeće administracije FormaPointa.

Postojeće FormaPoint funkcionalnosti vizualno uklopi u zajedničko korisničko sučelje AdminPointa 360.

Nemoj izrađivati zasebnu kopiju cijele aplikacije za FormaPoint. Koristi zajedničke module i posebne integracijske komponente samo tamo gdje su potrebne.

# FAZA 12 – ZAVRŠNO TESTIRANJE I POVEZIVANJE DOMENA

Nakon integracije FormaPointa izvrši cjelovito testiranje.

Provjeri:

- Postojeću javnu web-stranicu FormaPointa.
- Postojeći korisnički portal.
- Prijavu postojećih korisnika.
- Kreiranje narudžbi.
- Obradu narudžbi.
- Plaćanja.
- Izračune cijena.
- Popuste.
- Naknade.
- Dokumentaciju.
- Obavijesti.
- Administratorske funkcionalnosti.
- API komunikaciju.
- Izolaciju podataka.
- Sigurnost.
- Sinkronizaciju.
- Pristup novim modulima.

Usporedi novu administraciju s popisom svih postojećih FormaPoint funkcionalnosti.

Nemoj proglasiti integraciju završenom ako nedostaje ijedna postojeća funkcionalnost.

Tek nakon uspješnog testiranja i mog odobrenja pripremi povezivanje domene:

admin.formapoint.online

Ta domena treba prikazivati FormaPoint administraciju unutar AdminPointa 360.

AdminPoint 360 mora imati mogućnost povezivanja vlastite glavne domene za pristup centralnoj superadministraciji.

U budućnosti želim moći povezivati druge domene i poddomene s novim projektima bez potrebe za izradom novih administracijskih aplikacija.

Nemoj mijenjati postojeće produkcijske DNS zapise bez mog odobrenja.

Nemoj uklanjati staru FormaPoint administraciju dok nova nije u potpunosti provjerena i dok nisam odobrio prijelaz.

Osiguraj mogućnost povratka na staru administraciju ako se pojave problemi.

# TROŠKOVI I OGRANIČENJA

Prioritet je razvoj uz minimalne troškove.

Koristi:

- Besplatne open-source biblioteke.
- Postojeće dostupne razvojne resurse.
- Supabase besplatni paket gdje je prikladan.
- GitHub.
- Besplatno lokalno razvojno okruženje.
- Besplatan hosting za prototip gdje je dopuštena odgovarajuća uporaba.

Nemoj:

- Aktivirati plaćene pretplate.
- Kupovati domene.
- Aktivirati plaćene API-je.
- Uvoditi obvezne komercijalne servise.
- Aktivirati naplatu.
- Izvršavati stvarne financijske transakcije tijekom testiranja.

Dokumentiraj ograničenja besplatnih paketa, pozadinskih procesa, pohrane datoteka, slanja e-pošte i komercijalnog korištenja hostinga.

Ako je za produkcijski rad pojedine funkcionalnosti potreban dodatni poslužitelj ili plaćena infrastruktura, navedi to i predloži odgovarajuću besplatnu ili self-hosted alternativu gdje postoji.

# OPĆA PRAVILA IMPLEMENTACIJE

- Nemoj izrađivati samo vizualni prototip.
- Nemoj koristiti lažne funkcionalnosti.
- Nemoj ostavljati nefunkcionalne gumbe.
- Nemoj prikazivati izmišljene poslovne statistike.
- Nemoj koristiti statične podatke umjesto stvarne baze podataka.
- Nemoj nepotrebno duplicirati programski kod.
- Koristi zajedničke komponente.
- Koristi modularnu arhitekturu.
- Piši čist, održiv i dokumentiran kod.
- Implementiraj stvarnu poslovnu logiku.
- Implementiraj stvarne API-je.
- Implementiraj stvarnu kontrolu pristupa.
- Redovito izvršavaj testove.
- Redovito ažuriraj dokumentaciju.
- Nemoj prelaziti na novu fazu dok prethodna nije spremna.
- Nemoj izvršavati destruktivne migracije produkcijskih podataka.
- Nemoj objavljivati aplikaciju u produkciju bez potrebne provjere i odobrenja.

Ako tijekom razvoja uočiš dodatne korisne funkcionalnosti inspirirane Dolibarr ERP & CRM, EspoCRM ili ERPNext sustavima, evidentiraj ih u razvojnom planu i implementiraj u odgovarajućoj fazi, pod uvjetom da ne ugrožavaju postojeću arhitekturu.

# KONAČNI CILJ

AdminPoint 360 treba postati velika, moderna i univerzalna administrativno-poslovna platforma koja se može koristiti za:

- Administraciju poduzeća.
- Poslovanje obrta.
- Administraciju udruga.
- Upravljanje web-stranicama.
- Upravljanje webshopovima.
- Upravljanje vanjskim aplikacijama.
- Pružanje administrativnih usluga.
- Upravljanje e-poštom.
- Upravljanje dokumentacijom.
- Upravljanje financijama.
- Upravljanje zaposlenicima.
- Upravljanje projektima.
- Upravljanje korisničkom podrškom.
- Automatizaciju poslovanja.

Svaka organizacija i projekt mora moći samostalno koristiti samo one module koji su potrebni za njihovo poslovanje.

FormaPoint treba biti prva vanjska aplikacija integrirana s AdminPointom 360, ali AdminPoint 360 ne smije ovisiti o FormaPointu.

ZAPOČNI S FAZOM 1.

Prvo kreiraj potpuno novu aplikaciju AdminPoint 360, pripremi razvojni plan i dokumentaciju, postavi arhitekturu te započni stvarnu implementaciju.

Nemoj stati samo na pisanju plana.

Radi fazu po fazu i nastavljaj prema definiranom redoslijedu.

FormaPoint ostavi za posljednje dvije faze razvoja.