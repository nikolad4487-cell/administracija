# Faza 3 — sesije, profil i radni prostor (u izradi)

## Implementirano
- Prijava ostaje stvarna Supabase password autentifikacija. Verificirani JWT subject daje identitet; klijentski user_id nije prihvaćen.
- HttpOnly host-only access i refresh cookies, Secure/__Host- u produkciji, SameSite=Lax. Nema tokena u localStorageu ili propsima klijentskih komponenti.
- Refresh endpoint radi rotaciju kroz Supabase i provjerava app sesijski registar. Pristupni cookie najviše sat vremena, refresh cookie sedam dana; obnova dok je radni prostor otvoren svakih deset minuta, nakon isteka preko /session. Supabase projektne postavke mogu dodatno ograničiti trajanje.
- Registry auth_sessions i profiles.sessions_revoked_before blokiraju registrirane opozvane sesije i već izdane starije JWT-ove. Globalna odjava poziva i Supabase global logout; neuspjeh pružatelja vraća neuspjeh, ne glumi potpunu odjavu. Lokalna odjava označava vlastitu app sesiju opozvanom i briše oba cookieja.
- Provjera blokiranog profila na svakom API/autentifikacijskom zahtjevu. Profil se može stvoriti nakon stvarne Auth prijave, ali ne dodjeljuje članstva/uloge. Samostalno se može mijenjati samo display_name (kolumni grant + RLS). Korisnik ne može sam ukloniti blokadu ili pomaknuti cutoff.
- auth_events bilježi uspjele prijave, odjavu i promjenu lozinke bez e-mailova, tijela zahtjeva ili tokena. Neuspjeli neidentificirani pokušaji još nemaju trajan auth događaj; nema tvrdnje da je pun sigurnosni audit dovršen.
- Promjena lozinke zahtijeva trenutnu provjerenu sesiju i ponovni unos trenutačne lozinke. Nova lozinka minimalno 12 znakova; nakon uspjeha opoziv app sesija i pokušaj globalne provider odjave. Prikazuje se stvarno stanje ako je lozinka promijenjena, a odjava ne uspije. Taj tok nije testiran stvarnim mijenjanjem korisničkih lozinki.
- Ako provider navede verificiran MFA faktor, AAL1 sesija ne daje pristup. AAL2 je obavezan. Enrolment/challenge MFA UI još nije implementiran; takav račun dobiva jasnu poruku i ne postoji bypass.
- Radni prostor: responzivna sklopiva navigacija, gornja traka, organizacija/projekt, pretraživanje dostupnih projekata, aktivirani moduli, vlastite obavijesti, profil, aktivnost prijava, odjava, svijetla/tamna/sistemska tema i stanja praznog sadržaja/pogreške. Sve kartice prikazuju stvarne PostgreSQL zapise, bez demo statistika. Izbor projekta provjerava se poslužiteljski i RLS-om; tuđi ID vraća notFound. Popis je zasad ograničen na prvih 100 dopuštenih projekata.

## Obavezna SQL priprema prije objave koda
U istom razvojnom Supabase projektu kao postgres pokrenuti cijeli docs/sql/supabase-auth-setup.sql. Očekuje se pet migracija, uključujući 0005_auth_sessions.sql. Izvoz se regenerira s npm run db:export-auth, prethodni checksumovi se provjeravaju i migracije preskaču. Nema resetiranja korisnika ili poslovnih tablica. Potom objaviti ovaj commit na GitHub/Vercel i ponovno testirati.

Postojeća objava ostaje na fazi 2 dok se nova migracija ne potvrdi. Nova aplikacija namjerno ovisi o auth_sessions i cutoff stupcu; njihovo odsustvo ne zaobilazi ovlasti. Stare sesije bez refresh cookieja mogu zahtijevati novu prijavu.

## Provjereno
- npm test: 21 jedinični test, uključujući MFA fail-closed, cutoff, bounded JSON i ranije sigurnosne provjere.
- test:db: 25 rezultata, uključujući 7 provjera profila/sesija i roditeljski test uz prethodnu tenant regresiju.
- test:domains: 10 rezultata; test:storage: 12 rezultata; build i TypeScript prošli.
- SQL Editor bundle ponovljeno izvršen lokalno s istim checksumovima, pet migracija.
- npm run test:auth:live protiv lokalnog Next.js + lokalnog PostgreSQL-a s pravim Supabase Auth računima: oba login cookieja, radni prostor, spremanje/vraćanje profila, stvarna rotacija refresh tokena, globalni opoziv A i stari cookie/refresh, neovisnost B i lokalna odjava B prošli. Nije promijenjena nijedna lozinka niti poslana e-pošta. Test globalne odjave opozvao je Supabase sesije sintetičkog računa A.
- Stvarni Vercel tok nove faze 3 još nije testiran: potrebna je SQL migracija i objava. Vizualni prikaz i navigacija u stvarnom pregledniku nisu još testirani. Nova promjena lozinke nije testirana mutacijom stvarnih lozinki.

## Preostali opseg faze 3
Kontrolirana registracija/pozivnice i pravila potvrde e-maila, forgot-password/recovery callback, potpuni MFA enrolment/challenge UI, administratorska blokada korisnika i članstva kroz UI, lista svih sesija s pojedinačnim opozivom, distribuirani rate limiting i trajno evidentiranje neuspjelih prijava. Javna registracija/superadmin signup nisu dodani. Potrebna je sigurna konfiguracija slanja e-pošte i redirect adresa prije testiranja poštanskih tokova; nijedna poruka nije poslana.

Napredna globalna tražilica kroz aktivirane module, omiljeni moduli, prilagodljive dashboard kartice, kanban, kalendar, grafikoni, napredno filtriranje/sortiranje/straničenje i masovne akcije nisu prikazani kao gotovi. Poslovni moduli iz kasnijih faza nisu stvoreni kao lažni linkovi ili nefunkcionalni gumbi. Faza 3 nije završena.

Provjerene stvarne Supabase postavke: disable_signup=false i mailer_autoconfirm=false. Provider dakle dopušta registraciju i zahtijeva potvrdu e-maila; aplikacija zasad nema javni signup obrazac. To se ne predstavlja kao implementiran invitation-only režim. Nova potvrđena Auth prijava dobiva samo vlastiti profil, bez organizacije, projekta ili administratorskih ovlasti. Završna registracijska/pozivnička politika dio je preostalog rada faze 3.
