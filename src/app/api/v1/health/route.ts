import { database } from "@/lib/server/database";
import { readiness } from "@/lib/server/health";
import { logError } from "@/lib/server/logger";
export const dynamic = "force-dynamic";
export async function GET() {
 const requestId = crypto.randomUUID();
 try {
  const sql = database();
  const state = await readiness(sql ? async () => { await sql`select version from adminpoint_meta.schema_migrations order by version limit 1`; } : undefined);
  if (state.status === "unavailable") logError("database_probe_failed", requestId);
  return Response.json({ service: "adminpoint-360", ...state, requestId }, { status: state.status === "ready" ? 200 : 503, headers: { "Cache-Control": "no-store" } });
 } catch { logError("configuration_invalid", requestId); return Response.json({ status: "unavailable", requestId }, { status: 503 }); }
}
