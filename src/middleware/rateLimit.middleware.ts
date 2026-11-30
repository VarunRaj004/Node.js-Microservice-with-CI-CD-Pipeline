import rateLimit from "express-rate-limit";

// A factory, not a module-level singleton, so CREATE_RATE_LIMIT_MAX is read
// when createApp() runs rather than at import time.
export function createLinkCreationRateLimit() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: Number(process.env.CREATE_RATE_LIMIT_MAX ?? 30),
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many links created. Try again later." },
  });
}
