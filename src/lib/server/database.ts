import "server-only";
import postgres from "postgres";
import {databaseTls} from "./database-tls.mjs";
import { readConfig } from "./config";
const globalDb = globalThis as unknown as { adminpointSql?: ReturnType<typeof postgres> };
export function database() {
 const url = readConfig().DATABASE_URL;
 if (!url) return undefined;
 return globalDb.adminpointSql ??= postgres(url, { ssl: databaseTls(url), max: 5, connect_timeout: 3, idle_timeout: 20, prepare: false });
}
