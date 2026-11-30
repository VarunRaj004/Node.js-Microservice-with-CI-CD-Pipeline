import cors from "cors";
import express, { ErrorRequestHandler } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import swaggerUi from "swagger-ui-express";
import { logger } from "./logger.js";
import { openApiSpec } from "./openapi.js";
import { healthRouter } from "./routes/health.routes.js";
import { createLinksRouter } from "./routes/links.routes.js";
import { redirectRouter } from "./routes/redirect.routes.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: process.env.CORS_ORIGIN ?? "*" }));
  app.use(express.json());
  app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === "/health" } }));

  app.use(healthRouter);
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));
  app.use("/links", createLinksRouter());
  // Catch-all `/:code` redirect — must be mounted last, after every other
  // root-level route, or it would shadow them.
  app.use(redirectRouter);

  // Express 5 forwards a rejected handler promise here automatically, so
  // routes don't need an asyncHandler wrapper the way Express 4 required.
  const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
    req.log?.error({ err }, "unhandled request error");
    res.status(500).json({ error: "Internal server error" });
  };
  app.use(errorHandler);

  return app;
}
