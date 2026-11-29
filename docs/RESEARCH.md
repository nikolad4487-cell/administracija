# Početni pregled inspiracije — 29.11.2026.
Pregledani izvorni README dokumenti triju repozitorija putem raw.githubusercontent.com; nije kopiran aplikacijski kod, grafika ni predlošci.

- Dolibarr (GPL-3+): opcionalni moduli, third-party kontakti, ponuda → narudžba → dostava → račun → uplata; odvojeni moduli nabave, skladišta, HR i DMS. Za AdminPoint: zajednički poslovni entiteti i eksplicitne ovisnosti modula.
- EspoCRM (AGPLv3): kontakti, leadovi, prilike i slučajevi podrške; REST API i prilagodba entiteta metapodacima. Za AdminPoint: jedinstvena vremenska crta klijenta i zasebne definicije prilagođenih polja.
- ERPNext (GPLv3; licencu provjeriti prije eventualne ponovne uporabe): povezani računovodstvo, narudžbe, zalihe, proizvodnja, imovina i projekti. Za AdminPoint: provjerljivi dokumentni tokovi i precizno knjiženje.

Izvori: https://github.com/Dolibarr/dolibarr ; https://github.com/espocrm/espocrm ; https://github.com/frappe/erpnext .
Dokumentacijske stranice docs.espocrm.com, docs.frappe.io i wiki.dolibarr.org nisu bile dostupne iz ovog okruženja. Detaljna analiza njihovih poslovnih procesa ostaje otvorena prije odgovarajućih poslovnih faza. Ovo nije potpuna analiza dokumentacije.
Biblioteke se vode u package-lock.json s licencnim metapodacima; ponovno korištenje GPL/AGPL koda zahtijeva zasebnu provjeru kompatibilnosti. Vlastiti izvorni kod nije automatski licenciran odabirom tih inspiracija.
