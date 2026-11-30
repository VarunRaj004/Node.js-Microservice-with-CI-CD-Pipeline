import { Router } from "express";
import { z } from "zod";
import { requireApiKey } from "../middleware/apiKey.middleware.js";
import { createLinkCreationRateLimit } from "../middleware/rateLimit.middleware.js";
import {
  createLink,
  deleteLink,
  DuplicateCodeError,
  findLinkByCode,
  getRecentClicks,
  isExpired,
} from "../models/links.repo.js";
import { generateCode, isValidCustomCode } from "../utils/codeGenerator.js";
import { stringParam } from "../utils/requestParams.js";

const createLinkSchema = z.object({
  url: z.string().url(),
  code: z.string().optional(),
  expiresInDays: z.number().int().positive().optional(),
});

function shortUrlFor(code: string): string {
  const base = process.env.BASE_URL ?? "http://localhost:4100";
  return `${base}/${code}`;
}

// A factory, not a module-level router: CREATE_RATE_LIMIT_MAX (read inside
// createLinkCreationRateLimit()) must reflect the env at the time
// createApp() is called, not at the time this module was first imported —
// ESM caches the module, so a router built once at import time would keep
// whatever limit was set on the very first import, in prod and in tests.
export function createLinksRouter() {
  const linksRouter = Router();

  linksRouter.post("/", createLinkCreationRateLimit(), requireApiKey, async (req, res) => {
    const parsed = createLinkSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const { url, code, expiresInDays } = parsed.data;

    if (code && !isValidCustomCode(code)) {
      res.status(400).json({ error: "Custom code must be 3-32 chars of letters, digits, _ or -" });
      return;
    }

    const expiresAt = expiresInDays ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000) : undefined;

    // A custom code either lands or doesn't — no retry. A generated code is
    // random, so a collision (vanishingly rare at 7 chars from a 56-char
    // alphabet) just means try again with a fresh one.
    if (code) {
      try {
        const link = await createLink({ code, longUrl: url, expiresAt });
        res.status(201).json({ ...link, shortUrl: shortUrlFor(link.code) });
      } catch (err) {
        if (err instanceof DuplicateCodeError) {
          res.status(409).json({ error: "Code already in use" });
          return;
        }
        throw err;
      }
      return;
    }

    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const link = await createLink({ code: generateCode(), longUrl: url, expiresAt });
        res.status(201).json({ ...link, shortUrl: shortUrlFor(link.code) });
        return;
      } catch (err) {
        if (!(err instanceof DuplicateCodeError)) throw err;
      }
    }
    res.status(500).json({ error: "Could not generate a unique code, try again" });
  });

  linksRouter.get("/:code", async (req, res) => {
    const link = await findLinkByCode(stringParam(req, "code"));
    if (!link) {
      res.status(404).json({ error: "Link not found" });
      return;
    }
    res.json({ ...link, shortUrl: shortUrlFor(link.code), expired: isExpired(link) });
  });

  const statsQuerySchema = z.object({ limit: z.coerce.number().int().positive().max(100).optional() });

  linksRouter.get("/:code/stats", async (req, res) => {
    const parsed = statsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const code = stringParam(req, "code");
    const link = await findLinkByCode(code);
    if (!link) {
      res.status(404).json({ error: "Link not found" });
      return;
    }
    const recentClicks = await getRecentClicks(code, parsed.data.limit ?? 10);
    res.json({ code: link.code, totalClicks: link.clickCount, recentClicks });
  });

  linksRouter.delete("/:code", requireApiKey, async (req, res) => {
    const deleted = await deleteLink(stringParam(req, "code"));
    if (!deleted) {
      res.status(404).json({ error: "Link not found" });
      return;
    }
    res.status(204).end();
  });

  return linksRouter;
}
