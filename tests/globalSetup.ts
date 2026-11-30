// Runs once, in its own process, before any test file. Setting
// DATABASE_URL here (not in setupFiles) is what keeps `npm test` off the
// dev database by default — see docker/init-test-db.sh for the matching
// `shortener_test` database.
process.env.DATABASE_URL ??= "postgres://postgres:postgres@localhost:5434/shortener_test";
process.env.API_KEY ??= "test-api-key";
process.env.BASE_URL ??= "http://localhost:4100";

export async function setup() {
  const { runMigrations } = await import("../src/db/migrate.js");
  const { closePool } = await import("../src/db/pool.js");
  await runMigrations();
  await closePool();
}
