import postgres from 'postgres';
import {databaseTls} from '../src/lib/server/database-tls.mjs';
import { readdir, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
if (!process.env.DATABASE_URL) { console.error('Nedostaje DATABASE_URL. Postavite ga u .env.local.'); process.exit(1); }
const sql = postgres(process.env.DATABASE_URL, {max:1,ssl:databaseTls(process.env.DATABASE_URL)});
try {
 await sql.begin(async tx => {
  await tx`select pg_advisory_xact_lock(360001)`;
  await tx`create schema if not exists adminpoint_meta`;
  await tx`revoke all on schema adminpoint_meta from public`;
  await tx`create table if not exists adminpoint_meta.schema_migrations (version text primary key, checksum text not null, applied_at timestamptz not null default now())`;
  await tx`alter table adminpoint_meta.schema_migrations enable row level security`;
  const names = (await readdir(new URL('../migrations/', import.meta.url))).filter(n=>/^\d+.*\.sql$/.test(n)).sort();
  for (const version of names) {
   const source = await readFile(new URL('../migrations/'+version, import.meta.url),'utf8');
   const checksum = createHash('sha256').update(source).digest('hex');
   const existing = await tx`select checksum from adminpoint_meta.schema_migrations where version=${version}`;
   if (existing.length) { if(existing[0].checksum!==checksum) throw new Error('migration_changed'); continue; }
   await tx.unsafe(source);
   await tx`insert into adminpoint_meta.schema_migrations (version,checksum) values (${version},${checksum})`;
   console.log('Primijenjena migracija:',version);
  }
 });
 console.log('Migracije su ažurne.');
} catch { console.error('Migracija nije uspjela. Provjerite vezu, ovlasti i nepromjenjivost migracija.'); process.exitCode=1; }
finally { await sql.end(); }
