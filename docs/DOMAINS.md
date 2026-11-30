# Domene — faza 2
Domene se upravljaju isključivo kontroliranim operatorskim CLI-jem. Nema javnog API-ja za aktivaciju niti automatskog mijenjanja DNS-a.

1. Operator s migracijskom DATABASE_URL vezom dodaje domenu:
   `npm run domains -- add admin.example.com ORGANIZATION_UUID PROJECT_UUID`
2. Naredba ispisuje javni dokaz vlasništva: TXT naziv `_adminpoint.admin.example.com` i vrijednost `adminpoint-verification=TOKEN`. Ovo nije vjerodajnica za prijavu.
3. Vlasnik domene sam postavlja TXT zapis. Pričekati DNS propagaciju.
4. `npm run domains -- activate admin.example.com` radi stvarni TXT upit i tek potom postavlja verified_at/active.
5. `npm run domains -- status admin.example.com` prikazuje stanje; `deactivate` opoziva verifikaciju i pristup preko domene te rotira TXT token. CLI ispisuje novu TXT vrijednost; ažurirati dokaz vlasništva prije ponovne aktivacije. Stara provjera koja je već u tijeku ne može aktivirati domenu sa starim tokenom. Ponovna aktivacija ponovno provjerava DNS.

CNAME/A, povezivanje domene s hostingom i TLS certifikat su zasebni preduvjeti; točna vrijednost ovisi o hostingu. Ne mijenjati produkcijske zapise bez odobrenja. Aktivacija u bazi sama ne konfigurira hosting ni TLS. Periodično ponovno provjeravanje DNS vlasništva još nije implementirano.

`CENTRAL_APP_HOSTS` je eksplicitni popis glavnih deployment domena bez protokola ili puta. Ne postavljati wildcard. Središnja domena prikazuje samo RLS-dopuštene projekte. Prilagođena domena prikazuje samo pripadajući aktivni/verificirani projekt i samo ako korisnik ima članstvo i project.read. Nepoznata domena ne daje poslovne podatke. X-Forwarded-Host se ne koristi za odabir projekta. Host nije zamjena za autentifikaciju.

API koristi Bearer pristupni token verificiran na pouzdanom Supabase Auth /user endpointu. Nema dijeljenja kolačića među domenama. Prijavni UI, zasebne host-only sesije i allowlist callback adresa slijede u fazi 3; prilagođeni login izgled trenutačno postoji samo kao projektni metapodatak. Ne prihvaćati slobodan redirect URL od korisnika.

Projektni popis i datotečni API koriste zajednički scopedProjects/scopedProject upit. `npm run test:domains` provjerava stvarni PostgreSQL RLS zajedno s domenom, članstvom, proizvoljnim ID-ovima i ignoriranjem X-Forwarded-Host. Nema automatskog DNS mijenjanja ni aktivacije stvarnih domena tijekom testova.
