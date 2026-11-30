import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createLink } from "../src/models/links.repo.js";

const API_KEY = process.env.API_KEY!;
const app = createApp();

describe("GET /:code", () => {
  it("redirects to the long URL and counts the click", async () => {
    await request(app).post("/links").set("X-API-Key", API_KEY).send({ url: "https://example.com/target", code: "go-here" });

    const res = await request(app).get("/go-here");
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("https://example.com/target");

    const stats = await request(app).get("/links/go-here/stats");
    expect(stats.body.totalClicks).toBe(1);
    expect(stats.body.recentClicks).toHaveLength(1);
  });

  it("counts multiple clicks correctly", async () => {
    await request(app).post("/links").set("X-API-Key", API_KEY).send({ url: "https://example.com/multi", code: "multi-click" });
    await request(app).get("/multi-click");
    await request(app).get("/multi-click");
    await request(app).get("/multi-click");

    const stats = await request(app).get("/links/multi-click/stats");
    expect(stats.body.totalClicks).toBe(3);
  });

  it("returns 404 for an unknown code", async () => {
    const res = await request(app).get("/no-such-code");
    expect(res.status).toBe(404);
  });

  it("redirects for a link that expires in the future", async () => {
    await request(app).post("/links").set("X-API-Key", API_KEY).send({ url: "https://example.com/old", code: "future-link", expiresInDays: 1 });
    const res = await request(app).get("/future-link");
    expect(res.status).toBe(302);
  });

  it("returns 404 for an expired link instead of redirecting", async () => {
    // The API only accepts a future expiresInDays, so an already-expired
    // link is created directly through the repo, bypassing that guard.
    await createLink({ code: "expired-link", longUrl: "https://example.com/old", expiresAt: new Date(Date.now() - 1000) });
    const res = await request(app).get("/expired-link");
    expect(res.status).toBe(404);
  });
});
