# Pokretanje i produkcija
Razvoj: Node 24, `npm ci`, `.env.local` iz primjera, `npm run db:migrate`, `npm run dev`.
Produkcija: zasebna baza i sigurno postavljen DATABASE_URL; `APP_ENV=production`; `npm ci`, `npm run db:migrate`, `npm run build`, `npm start`. Produkcijske tajne ne kopirati u checkout. APP_ENV opisuje okruženje; NODE_ENV postavlja Next.js.

Vercel je mogući budući web hosting, nije aktiviran. Samostalni Node hosting je alternativa. Supabase projekt nije kreiran; lokalni PostgreSQL validira infrastrukturu faze 1. Auth i Storage tek slijede. Besplatni Supabase ima ograničenja kvote, mirovanja i dostupnosti backupa; prije produkcije provjeriti aktualne uvjete. Vercel besplatni plan ima ograničenja komercijalne uporabe i funkcija; provjeriti pravo uporabe. Besplatni paket nije jamstvo produkcijske dostupnosti.

IMAP, zakazano slanje, antivirusna obrada i automatizacija trebaju zaseban worker, npr. self-hosted Node proces. Ne pretpostavljati trajne procese na Vercelu. Troškovi domene, SMTP-a, pohrane i poslužitelja nisu odobreni.

Nijedna produkcija ni DNS nisu promijenjeni. Objava traži testove, sigurnosnu provjeru i korisničko odobrenje. Nova cloud instanca i vraćanje snapshota moraju se posebno provjeriti; živi procesi se ponovno pokreću.
