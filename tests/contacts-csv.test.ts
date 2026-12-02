import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseContactsCsv,CONTACT_CSV_TEMPLATE} from '../src/lib/business/contacts-csv';
test('CSV contacts accept the template, BOM and Croatian exported headings',()=>{
 assert.equal(parseContactsCsv(CONTACT_CSV_TEMPLATE)[0].kind,'osoba');
 const [row]=parseContactsCsv('\uFEFFNaziv;Vrsta;E-mail;Telefon;OIB;Adresa;Opis;Aktivno\r\nTvrtka;tvrtka;INFO@EXAMPLE.INVALID;091 222 333;123;Zagreb;Opis;ne');
 assert.equal(row.email,'info@example.invalid');assert.equal(row.active,false);assert.equal(row.tax_id,'123');
});
test('quoted CSV preserves delimiters, escaped quotes and multiline text',()=>{
 const [row]=parseContactsCsv('name,description\n"A, B","Redak 1\nRedak ""2"""');assert.equal(row.name,'A, B');assert.equal(row.description,'Redak 1\nRedak "2"');
});
test('CSV rejects malformed framing, schema spoofing and mismatched records',()=>{
 for(const csv of ['name;organization_id\nN;forged','name;Naziv\nA;B','email\na@example.invalid','name;email\nN','name\n"Unclosed','name\n"Closed"garbage','name;active\nN;perhaps','name;email\nN;invalid','name;kind\nN;administrator'])assert.throws(()=>parseContactsCsv(csv));
});
test('CSV bounds a whole import and never interprets formula text as code',()=>{
 assert.throws(()=>parseContactsCsv('name\n'+'X'.repeat(262145)));assert.throws(()=>parseContactsCsv('name\n'+Array.from({length:501},()=> 'Client').join('\n')));
 assert.equal(parseContactsCsv('name\n=1+2')[0].name,'=1+2');
});
