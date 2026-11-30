import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

const API_KEY = process.env.API_KEY!;
const app = createApp();

describe("POST /links", () => {
  it("creates a link with a generated code", async () => {
    const res = await request(app).post("/links").set("X-API-Key", API_KEY).send({ url: "https://example.com/a" });
    expect(res.status).toBe(201);
    expect(res.body.code).toMatch(/^[2-9A-HJ-NP-Za-km-z]{7}$/);
    expect(res.body.longUrl).toBe("https://example.com/a");
    expect(res.body.shortUrl).toContain(res.body.code);
    expect(res.body.clickCount).toBe(0);
  });

  it("creates a link with a custom code", async () => {
    const res = await request(app).post("/links").set("X-API-Key", API_KEY).send({ url: "https://example.com/b", code: "my-link" });
    expect(res.status).toBe(201);
    expect(res.body.code).toBe("my-link");
  });

  it("rejects a duplicate custom code (409)", async () => {
    await request(app).post("/links").set("X-API-Key", API_KEY).send({ url: "https://example.com/c", code: "dupe" });
    const res = await request(app).post("/links").set("X-API-Key", API_KEY).send({ url: "https://example.com/d", code: "dupe" });
    expect(res.status).toBe(409);
  });

  it("rejects an invalid custom code (400)", async () => {
    const res = await request(app).post("/links").set("X-API-Key", API_KEY).send({ url: "https://example.com/e", code: "a" });
    expect(res.status).toBe(400);
  });

  it("rejects an invalid URL (400)", async () => {
    const res = await request(app).post("/links").set("X-API-Key", API_KEY).send({ url: "not-a-url" });
    expect(res.status).toBe(400);
  });

  it("rejects requests without an API key (401)", async () => {
    const res = await request(app).post("/links").send({ url: "https://example.com/f" });
    expect(res.status).toBe(401);
  });

  it("rejects requests with the wrong API key (401)", async () => {
    const res = await request(app).post("/links").set("X-API-Key", "wrong").send({ url: "https://example.com/g" });
    expect(res.status).toBe(401);
  });
});

describe("GET /links/:code", () => {
  it("returns link metadata", async () => {
    await request(app).post("/links").set("X-API-Key", API_KEY).send({ url: "https://example.com/h", code: "meta-check" });
    const res = await request(app).get("/links/meta-check");
    expect(res.status).toBe(200);
    expect(res.body.longUrl).toBe("https://example.com/h");
    expect(res.body.expired).toBe(false);
  });

  it("returns 404 for an unknown code", async () => {
    const res = await request(app).get("/links/does-not-exist");
    expect(res.status).toBe(404);
  });
});

describe("DELETE /links/:code", () => {
  it("deletes a link", async () => {
    await request(app).post("/links").set("X-API-Key", API_KEY).send({ url: "https://example.com/i", code: "to-delete" });
    const del = await request(app).delete("/links/to-delete").set("X-API-Key", API_KEY);
    expect(del.status).toBe(204);
    const get = await request(app).get("/links/to-delete");
    expect(get.status).toBe(404);
  });

  it("rejects delete without an API key (401)", async () => {
    await request(app).post("/links").set("X-API-Key", API_KEY).send({ url: "https://example.com/j", code: "guarded" });
    const res = await request(app).delete("/links/guarded");
    expect(res.status).toBe(401);
  });

  it("returns 404 deleting a code that doesn't exist", async () => {
    const res = await request(app).delete("/links/ghost-code").set("X-API-Key", API_KEY);
    expect(res.status).toBe(404);
  });
});
