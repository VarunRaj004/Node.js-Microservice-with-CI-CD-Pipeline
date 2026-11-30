import type { Request } from "express";

// Express 5 types every named param as `string | string[]` to account for
// repeating/wildcard route patterns (e.g. `{*splat}`). None of this
// service's routes use that syntax — every param here comes from a plain
// `/:code` segment — so this narrows it in one place instead of an
// `as string` cast at every call site.
export function stringParam(req: Request, name: string): string {
  const value = req.params[name];
  return Array.isArray(value) ? value[0] : value;
}
