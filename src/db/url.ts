/**
 * Find the Postgres connection string. Vercel's Neon integration sets DATABASE_URL by default,
 * but a custom prefix renames it (e.g. STORAGE_DATABASE_URL), so accept those too.
 * Runtime queries prefer the pooled URL; schema changes (`unpooled: true`) prefer the direct one.
 */
export function getDatabaseUrl(
  env: NodeJS.ProcessEnv = process.env,
  opts: { unpooled?: boolean } = {},
): string | undefined {
  const keys = Object.keys(env).filter((k) => env[k]);
  if (opts.unpooled) {
    const direct = keys.find((k) => /(DATABASE|POSTGRES)_URL(_NON_POOLING|_UNPOOLED)$/.test(k));
    if (direct) return env[direct];
  }
  const pooled = env.DATABASE_URL ?? env.POSTGRES_URL;
  if (pooled) return pooled;
  const key = keys.find((k) => /(DATABASE|POSTGRES)_URL$/.test(k));
  return key ? env[key] : undefined;
}
