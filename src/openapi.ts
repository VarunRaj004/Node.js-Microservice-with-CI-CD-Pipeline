// Served at /docs via swagger-ui-express. Kept as a plain object (not a
// .yaml file) so there's no extra parser dependency for something this small.
export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "URL Shortener Microservice",
    version: "0.1.0",
    description: "Create short links, redirect through them, and read click analytics.",
  },
  paths: {
    "/links": {
      post: {
        summary: "Create a short link",
        security: [{ apiKey: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["url"],
                properties: {
                  url: { type: "string", format: "uri" },
                  code: { type: "string", description: "Optional custom short code (3-32 chars)" },
                  expiresInDays: { type: "integer", minimum: 1 },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Link created" },
          "400": { description: "Invalid request body" },
          "409": { description: "Custom code already in use" },
          "429": { description: "Rate limit exceeded" },
        },
      },
    },
    "/links/{code}": {
      get: {
        summary: "Get link metadata",
        parameters: [{ name: "code", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Link metadata" }, "404": { description: "Not found" } },
      },
      delete: {
        summary: "Delete a short link",
        security: [{ apiKey: [] }],
        parameters: [{ name: "code", in: "path", required: true, schema: { type: "string" } }],
        responses: { "204": { description: "Deleted" }, "404": { description: "Not found" } },
      },
    },
    "/links/{code}/stats": {
      get: {
        summary: "Get click analytics for a link",
        parameters: [
          { name: "code", in: "path", required: true, schema: { type: "string" } },
          { name: "limit", in: "query", schema: { type: "integer", maximum: 100 } },
        ],
        responses: { "200": { description: "Click stats" }, "404": { description: "Not found" } },
      },
    },
    "/{code}": {
      get: {
        summary: "Redirect to the long URL and record a click",
        parameters: [{ name: "code", in: "path", required: true, schema: { type: "string" } }],
        responses: { "302": { description: "Redirect" }, "404": { description: "Not found or expired" } },
      },
    },
    "/health": { get: { summary: "Liveness probe", responses: { "200": { description: "ok" } } } },
    "/ready": { get: { summary: "Readiness probe", responses: { "200": { description: "ready" }, "503": { description: "not ready" } } } },
  },
  components: {
    securitySchemes: {
      apiKey: { type: "apiKey", in: "header", name: "X-API-Key" },
    },
  },
};
