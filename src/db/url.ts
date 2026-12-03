/**
 * Find the Postgres connection string. Vercel's Neon integration sets DATABASE_URL by default,
 * but a custom prefix renames it (e.g. STORAGE_DATABASE_URL), so accept those too.
 * Prefers pooled URLs over *_UNPOOLED / *_NON_POOLING.
 */
export function getDatabaseUrl(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const direct = env.DATABASE_URL ?? env.POSTGRES_URL;
  if (direct) return direct;
  const key = Object.keys(env).find(
    (k) => /(DATABASE|POSTGRES)_URL$/.test(k) && !/UNPOOLED|NON_POOLING/.test(k) && env[k],
  );
  return key ? env[key] : undefined;
}
