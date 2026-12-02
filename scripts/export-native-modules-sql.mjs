import './export-supabase-sql.mjs';
import {readFile,writeFile} from 'node:fs/promises';
const dir=new URL('../docs/sql/',import.meta.url),core=await readFile(new URL('supabase-setup.sql',dir),'utf8');
const guard=`
do $native_upgrade$ begin
 if to_regclass('adminpoint_meta.schema_migrations') is null or to_regclass('adminpoint.projects') is null then raise exception 'Ovaj bundle je nadogradnja postojece AdmiNova baze, ne FormaPoint izvornika.';end if;
 if not exists(select 1 from adminpoint.projects where id='cba6b7cd-5090-4576-9f4e-0400c388c6da' and mode='adapter') then raise exception 'Ovo nije trazena AdmiNova baza s postojecim FormaPoint projektom.';end if;
end $native_upgrade$;
`;
const source=await readFile(new URL('../migrations/0010_project_connections.sql',import.meta.url),'utf8');
const bindings=source.slice(source.indexOf('-- Explicitly map'),source.indexOf('create function adminpoint.ensure_formapoint_transport'));
const closure=await readFile(new URL('../migrations/0014_native_dependency_closure.sql',import.meta.url),'utf8');
const activation=await readFile(new URL('../migrations/0020_requested_native_activation.sql',import.meta.url),'utf8');
await writeFile(new URL('supabase-native-modules.sql',dir),core.replace('begin;\n','begin;\n'+guard).replace('\ncommit;\n-- Expected:','\n'+bindings+'\n'+closure+'\n'+activation+'\ncommit;\n-- Expected:'));
console.log('SQL: docs/sql/supabase-native-modules.sql');
