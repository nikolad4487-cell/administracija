import {resourceByCode} from './catalog';
import {parseRecord} from './validation';
export const CONTACT_CSV_TEMPLATE='name;kind;email;phone;tax_id;address;description;active\r\nPrimjer klijenta;osoba;primjer@example.invalid;;;;;true\r\n';
const headers:Record<string,string>={name:'name',naziv:'name',kind:'kind',vrsta:'kind',email:'email','e-mail':'email',phone:'phone',telefon:'phone',tax_id:'tax_id',oib:'tax_id',address:'address',adresa:'address',description:'description',opis:'description',active:'active',aktivno:'active'};
function csvRows(text:string){
 text=text.replace(/^\uFEFF/,'');const first=text.split(/\r?\n/).find(line=>line.trim())||'',delimiter=[';',',','\t'].map(c=>({c,n:first.split(c).length})).sort((a,b)=>b.n-a.n)[0].c;
 const rows:string[][]=[];let row:string[]=[],value='',quoted=false,closed=false;
 const cell=()=>{row.push(value);value='';closed=false;},line=()=>{cell();if(row.some(v=>v.trim()))rows.push(row);row=[];if(rows.length>501)throw Error('Uvoz je ograničen na 500 kontakata.');};
 for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){value+='"';i++;}else{quoted=false;closed=true;}}else value+=c;continue;}
  if(c===delimiter){cell();continue;}if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;line();continue;}
  if(closed){if(c===' '||c==='\t')continue;throw Error('Neispravan CSV: tekst nakon zatvorenih navodnika.');}
  if(c==='"'){if(value!=='')throw Error('Neispravan CSV: navodnici unutar polja.');quoted=true;}else value+=c;
 }
 if(quoted)throw Error('Neispravan CSV: nedostaju završni navodnici.');if(value||row.length||closed)line();return rows;
}
export function parseContactsCsv(text:string){
 if(new TextEncoder().encode(text).length>262144)throw Error('CSV smije imati najviše 256 KiB.');
 const rows=csvRows(text),heading=rows.shift();if(!heading)throw Error('CSV je prazan.');const columns=heading.map(v=>headers[v.trim().toLocaleLowerCase('hr')]);if(columns.some(c=>!c))throw Error('CSV sadrži nepodržano zaglavlje. Koristite predložak.');if(new Set(columns).size!==columns.length)throw Error('CSV ponavlja isti stupac.');if(!columns.includes('name'))throw Error('CSV treba stupac name ili Naziv.');if(!rows.length)throw Error('CSV nema kontakata.');
 return rows.map((row,index)=>{if(row.length!==columns.length)throw Error(`Redak ${index+2}: broj stupaca ne odgovara zaglavlju.`);const data:Record<string,unknown>={kind:'osoba',active:true};row.forEach((v,i)=>{const key=columns[i],value=v.trim();if(key==='active'){if(!value)return;const normalized=value.toLowerCase();if(!['true','false','1','0','da','ne'].includes(normalized))throw Error(`Redak ${index+2}: Aktivno treba biti true/false ili da/ne.`);data.active=['true','1','da'].includes(normalized);}else if(value)data[key]=key==='email'?value.toLowerCase():value;});try{return parseRecord(resourceByCode('contacts')!,data);}catch{throw Error(`Redak ${index+2}: provjerite naziv, e-mail, vrstu i duljinu polja.`);}});
}
