import {z} from 'zod';
const resource=(title:string,table:string,fields:Record<string,string>)=>({title,table,fields});
// Closed projection. No settings/secrets, arbitrary tables, SQL, RPC or mutations.
export const fpResources={
 services:resource('Usluge','services',{id:'ID',name:'Naziv',category:'Kategorija',price_cents:'Cijena (centi)',active:'Aktivno'}),
 categories:resource('Kategorije','service_categories',{id:'ID',name:'Naziv',slug:'Slug'}),
 packages:resource('Paketi usluga','service_variants',{id:'ID',service_id:'Usluga',name:'Naziv',price_cents:'Cijena (centi)'}),
 orders:resource('Narudžbe','orders',{id:'ID',number:'Broj',title:'Naziv',status:'Status',total_cents:'Ukupno (centi)',paid_cents:'Plaćeno (centi)',due_at:'Rok'}),
 quotes:resource('Ponude','quotes',{id:'ID',order_id:'Narudžba',version:'Verzija',total_cents:'Ukupno (centi)',expires_at:'Vrijedi do',accepted_at:'Prihvaćeno'}),
 payments:resource('Plaćanja','payments',{id:'ID',order_id:'Narudžba',amount_cents:'Iznos (centi)',refunded_cents:'Vraćeno (centi)',provider:'Pružatelj',status:'Status'}),
 promotions:resource('Kuponi','promo_codes',{id:'ID',code:'Kod',kind:'Vrsta',value:'Vrijednost',active:'Aktivno',expires_at:'Vrijedi do'}),
 users:resource('Korisnici','profiles',{id:'ID',first_name:'Ime',last_name:'Prezime',created_at:'Kreirano'}),
 support:resource('Podrška','support_tickets',{id:'ID',subject:'Predmet',category:'Kategorija',status:'Status',created_at:'Kreirano'}),
 inquiries:resource('Upiti','contact_requests',{id:'ID',name:'Ime',created_at:'Zaprimljeno'}),
 pages:resource('Stranice','content_pages',{id:'ID',slug:'Slug',title:'Naslov',published:'Objavljeno'}),
 portfolio:resource('Portfolio','portfolio_items',{id:'ID',title:'Naslov',published:'Objavljeno',scan_status:'Status datoteke'}),
 newsletter:resource('Newsletter','newsletter_campaigns',{id:'ID',subject:'Naslov',status:'Status',created_at:'Kreirano'}),
 seo:resource('SEO stranice','seo_pages',{id:'ID',path:'Putanja',title:'Naslov',indexable:'Indeksiranje'}),
 audit:resource('Revizijski zapisi','audit_logs',{id:'ID',action:'Radnja',entity_id:'Zapis',created_at:'Vrijeme'}),
} as const;
export type FpResource=keyof typeof fpResources;
export const fpQuery=z.object({resource:z.enum(Object.keys(fpResources) as [FpResource,...FpResource[]]),offset:z.coerce.number().int().min(0).max(10000).default(0)});
export const fpLogin=z.object({action:z.literal('connect'),email:z.email().max(254),password:z.string().min(1).max(1024)}).strict();
export const remoteUser=z.object({id:z.string().uuid(),factors:z.array(z.object({status:z.string()})).optional()});
export function hasSourceMfa(user:z.infer<typeof remoteUser>,token:string){
 if(!user.factors?.some(f=>f.status==='verified'))return true;
 try{return JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString('utf8')).aal==='aal2';}catch{return false;}
}
