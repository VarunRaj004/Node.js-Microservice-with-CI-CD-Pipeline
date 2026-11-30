import { Router } from "express";
import { findLinkByCode, isExpired, recordClick } from "../models/links.repo.js";
import { stringParam } from "../utils/requestParams.js";

export const redirectRouter = Router();

// Mounted last (see app.ts) — this is a catch-all `/:code` at the root, so
// every other root-level route must be registered before it.
redirectRouter.get("/:code", async (req, res) => {
  const link = await findLinkByCode(stringParam(req, "code"));
  if (!link || isExpired(link)) {
    res.status(404).json({ error: "Link not found" });
    return;
  }
  await recordClick(link.code, req.header("referer") ?? null);
  res.redirect(302, link.longUrl);
});
