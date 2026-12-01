import './export-supabase-sql.mjs';
import {readFile,writeFile} from 'node:fs/promises';
const dir=new URL('../docs/sql/',import.meta.url),core=await readFile(new URL('supabase-setup.sql',dir),'utf8'),end=core.indexOf('\ncommit;\n-- Expected:');
if(end<0)throw Error('Missing core SQL boundary');
let bootstrap=await readFile(new URL('bootstrap-formapoint-project.sql',dir),'utf8');
bootstrap=bootstrap.replace("and configuration->>'read_only'='true'", "and (configuration->>'read_only'='true' or(configuration->>'read_only'='false' and configuration->>'access_mode'='administration'))");
const enable=`
-- Explicit owner-authorized upgrade of only the named FormaPoint project.
update adminpoint.integrations set configuration=configuration||'{"read_only":false,"access_mode":"administration"}'::jsonb
 where project_id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and adapter='formapoint' and enabled
 and configuration->>'source_origin'='https://heseilggogbtmqeuwlku.supabase.co';
`;
await writeFile(new URL('supabase-formapoint-administration.sql',dir),'-- AdmiNova SQL Editor ONLY. Enables complete FormaPoint UI/proxy for the requested owner. No source database migration.\n'+core.slice(0,end)+'\n'+bootstrap+'\n'+enable+'\ncommit;\nselect version from adminpoint_meta.schema_migrations order by version;\n');
console.log('SQL: docs/sql/supabase-formapoint-administration.sql');
