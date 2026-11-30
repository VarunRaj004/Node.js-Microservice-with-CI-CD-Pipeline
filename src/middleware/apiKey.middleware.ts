import type { NextFunction, Request, Response } from "express";

// A single shared key, not per-user auth — this service has no concept of
// users, just trusted callers (your other services/scripts) allowed to
// create and delete links. Reads (redirect, stats) stay open.
export function requireApiKey(req: Request, res: Response, next: NextFunction): void {
  const provided = req.header("X-API-Key");
  if (!provided || provided !== process.env.API_KEY) {
    res.status(401).json({ error: "Missing or invalid API key" });
    return;
  }
  next();
}
