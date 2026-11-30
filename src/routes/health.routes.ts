import { Router } from "express";
import { getPool } from "../db/pool.js";

export const healthRouter = Router();

// Liveness: is the process up at all. Never touches the DB — a slow/down
// database shouldn't make an orchestrator kill a perfectly fine process.
healthRouter.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Readiness: can this instance actually serve traffic right now. Used by a
// load balancer/orchestrator to decide whether to route requests to it.
healthRouter.get("/ready", async (_req, res) => {
  try {
    await getPool().query("SELECT 1");
    res.json({ status: "ready" });
  } catch {
    res.status(503).json({ status: "not ready" });
  }
});
