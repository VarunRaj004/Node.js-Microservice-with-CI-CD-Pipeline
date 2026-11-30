import { Pool } from "pg";

// Lazy singleton: built on first use, not at import time, so tests can set
// DATABASE_URL before anything actually connects.
let pool: Pool | undefined;

export function getPool(): Pool {
  if (!pool) {
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
  }
  return pool;
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}
