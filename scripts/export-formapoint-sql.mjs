import './export-supabase-sql.mjs';
import {readFile,writeFile} from 'node:fs/promises';
const dir=new URL('../docs/sql/',import.meta.url),core=await readFile(new URL('supabase-setup.sql',dir),'utf8'),end=core.indexOf('\ncommit;\n-- Expected:');
if(end<0)throw Error('Missing core SQL boundary');
const bootstrap=await readFile(new URL('bootstrap-formapoint-project.sql',dir),'utf8');
await writeFile(new URL('supabase-formapoint-setup.sql',dir),'-- AdmiNova only: checksum migrations + project for admin@formapoint.online, atomic. No FormaPoint DB mutation.\n'+core.slice(0,end)+'\n'+bootstrap+'\ncommit;\nselect version from adminpoint_meta.schema_migrations order by version;\n');
console.log('SQL: docs/sql/supabase-formapoint-setup.sql');
