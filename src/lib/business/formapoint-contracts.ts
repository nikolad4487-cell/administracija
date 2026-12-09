import type {Resource} from './catalog';
// Canonical module fields are translated by the provider, not copied into another business database.
export const FORMAPOINT_LEGAL_PAGE_SLUGS=['uvjeti-koristenja','pravila-privatnosti','kolacici','otkazivanje-i-povrati','prigovori'] as const;
export const sourceAliases:Record<string,Record<string,string>>={orders:{name:'title',client_id:'user_id',due_on:'due_at'},pages:{name:'title'},portfolio:{name:'title'},seo_pages:{name:'title'},tickets:{description:'body'}};
export function formapointResource(resource:Resource):Resource{
 let result:Resource={...resource,fields:resource.fields.map(f=>({...f}))};
 if(resource.code==='contacts'){result.fields=[...result.fields.filter(f=>['name','email','phone'].includes(f.key)),{key:'order_count',label:'Broj narudžbi',kind:'integer'},{key:'created_at',label:'Registracija',kind:'datetime'}];result.columns=['name','email','phone','order_count'];result.create=false;result.edit=false;result.archive=false;}
 if(resource.code==='orders')result.fields=result.fields.map(f=>f.key==='client_id'?{...f,label:'Korisnik',reference:'source_users'}:f.key==='due_on'?{...f,kind:'datetime'}:f);
 if(resource.code==='messages')result.fields=result.fields.filter(f=>f.key!=='subject');
 if(resource.code==='tickets'){result.fields=result.fields.filter(f=>f.key!=='priority');result.columns=['subject','category','status','created_at'];}
 result.fields=result.fields.map(f=>(resource.code==='pages'&&f.key==='content'||resource.code==='newsletter_templates'&&f.key==='html'||resource.code==='seo_articles'&&f.key==='body')?{...f,max:100000}:f);
 return result;
}
