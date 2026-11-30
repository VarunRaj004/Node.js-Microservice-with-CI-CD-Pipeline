import { beforeEach } from "vitest";
import { getPool } from "../src/db/pool.js";

process.env.DATABASE_URL ??= "postgres://postgres:postgres@localhost:5434/shortener_test";
process.env.API_KEY ??= "test-api-key";
process.env.BASE_URL ??= "http://localhost:4100";

// Each test file (and fileParallelism is off, so each test) starts from an
// empty table rather than reusing rows another file left behind.
beforeEach(async () => {
  await getPool().query("TRUNCATE TABLE click_events, links RESTART IDENTITY CASCADE");
});
