import './export-supabase-sql.mjs';
import {readFile,writeFile} from 'node:fs/promises';
const dir=new URL('../docs/sql/',import.meta.url);
const core=await readFile(new URL('supabase-setup.sql',dir),'utf8');
await writeFile(new URL('supabase-auth-setup.sql',dir),'-- AdmiNova phase 3: profile, session ledger and revocation.\n-- Existing numbered migrations are checksum-verified and skipped.\n'+core);
console.log('SQL nadogradnja: docs/sql/supabase-auth-setup.sql');
