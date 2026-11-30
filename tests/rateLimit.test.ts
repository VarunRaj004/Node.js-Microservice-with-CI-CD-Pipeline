import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

const API_KEY = process.env.API_KEY!;

describe("link-creation rate limit", () => {
  const original = process.env.CREATE_RATE_LIMIT_MAX;
  beforeAll(() => {
    process.env.CREATE_RATE_LIMIT_MAX = "2";
  });
  afterAll(() => {
    process.env.CREATE_RATE_LIMIT_MAX = original;
  });

  it("blocks requests past the configured limit", async () => {
    const app = createApp();
    const first = await request(app).post("/links").set("X-API-Key", API_KEY).send({ url: "https://example.com/1" });
    const second = await request(app).post("/links").set("X-API-Key", API_KEY).send({ url: "https://example.com/2" });
    const third = await request(app).post("/links").set("X-API-Key", API_KEY).send({ url: "https://example.com/3" });

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(third.status).toBe(429);
  });
});
