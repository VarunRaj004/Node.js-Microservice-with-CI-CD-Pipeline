import "dotenv/config";
import { createApp } from "./app.js";
import { runMigrations } from "./db/migrate.js";
import { logger } from "./logger.js";

const PORT = Number(process.env.PORT ?? 4100);

async function main() {
  await runMigrations();
  const app = createApp();
  app.listen(PORT, () => {
    logger.info(`Listening on port ${PORT}`);
  });
}

main().catch((err) => {
  logger.error({ err }, "Failed to start server");
  process.exit(1);
});
