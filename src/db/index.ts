import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { neon } from "@neondatabase/serverless";
import { Pool } from "pg";
import * as schema from "./schema";
import { getDatabaseUrl } from "./url";

const url = getDatabaseUrl();
if (!url) throw new Error("No database URL found (expected DATABASE_URL)");

// Neon (production / Vercel) uses the HTTP driver; anything else (local Postgres) uses node-postgres.
const isNeon = /neon\.tech|neon\.build/.test(url);

const g = globalThis as unknown as { __db?: ReturnType<typeof make> };
function make() {
  return isNeon ? drizzleNeon(neon(url!), { schema }) : drizzlePg(new Pool({ connectionString: url }), { schema });
}
export const db = (g.__db ??= make()) as ReturnType<typeof drizzlePg<typeof schema>>;
export * from "./schema";
