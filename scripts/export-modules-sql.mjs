import './export-supabase-sql.mjs';
import {readFile,writeFile} from 'node:fs/promises';
const dir=new URL('../docs/sql/',import.meta.url);
const core=await readFile(new URL('supabase-setup.sql',dir),'utf8');
await writeFile(new URL('supabase-modules-setup.sql',dir),'-- AdmiNova module registry. Existing numbered migrations are checksum-verified and skipped.\n'+core);
console.log('SQL nadogradnja: docs/sql/supabase-modules-setup.sql');
