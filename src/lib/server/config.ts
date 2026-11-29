import { z } from "zod";
const schema = z.object({ APP_ENV: z.enum(["development", "test", "production"]).default("development"), DATABASE_URL: z.string().url().optional() });
export function readConfig(env: Record<string, string | undefined> = process.env) {
 return schema.parse({ APP_ENV: env.APP_ENV, DATABASE_URL: env.DATABASE_URL || undefined });
}
