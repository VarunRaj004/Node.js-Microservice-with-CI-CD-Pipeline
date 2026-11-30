# URL Shortener Microservice

[![CI/CD](https://github.com/VarunRaj004/Node.js-Microservice-with-CI-CD-Pipeline/actions/workflows/ci.yml/badge.svg)](https://github.com/VarunRaj004/Node.js-Microservice-with-CI-CD-Pipeline/actions/workflows/ci.yml)

A small, production-shaped Node.js microservice — REST API, automated tests, Docker, and a GitHub Actions CI/CD pipeline that builds and publishes a versioned image to GitHub Container Registry.

The API itself (create a short link, redirect through it, read click analytics) is intentionally simple — the point of this project is the pipeline and the operational scaffolding around it, not the business logic.

## Stack

- Node.js 22 + TypeScript (ESM, `NodeNext` resolution)
- Express 5
- PostgreSQL (`pg`, raw parameterized SQL, no ORM)
- Vitest + Supertest for tests, with a dedicated `shortener_test` database
- Docker (multi-stage build) + Docker Compose for local dev
- GitHub Actions: audit → lint → typecheck → test → build → Trivy scan → push to `ghcr.io` → smoke-test the published image

## API

| Method | Path               | Auth            | Description |
|--------|--------------------|-----------------|--------------|
| POST   | `/links`            | `X-API-Key`     | Create a short link (optional custom code, optional expiry) |
| GET    | `/links/:code`      | —               | Link metadata |
| GET    | `/links/:code/stats`| —               | Click count + recent click events |
| DELETE | `/links/:code`      | `X-API-Key`     | Delete a link |
| GET    | `/:code`            | —               | Redirect to the long URL, records a click |
| GET    | `/health`           | —               | Liveness probe |
| GET    | `/ready`            | —               | Readiness probe (checks DB connectivity) |
| GET    | `/docs`             | —               | Swagger UI |

Writes (`POST`/`DELETE`) require a shared `X-API-Key` header — this service has no concept of end users, just trusted callers. Link creation is rate-limited (30/15min by default).

## Local development

```bash
cp .env.example .env
docker compose up -d postgres
npm install
npm run dev
```

The dev server runs migrations automatically on startup. Visit `http://localhost:4100/docs` for the API docs.

## Tests

```bash
docker compose up -d postgres   # also creates the shortener_test database
npm test
```

Tests run against `shortener_test`, a separate database on the same Postgres instance — `npm test` never touches the `shortener` dev database.

## Docker

```bash
docker compose up -d --build
```

Builds and runs the full stack (Postgres + the service) locally, matching what CI builds, scans, and pushes to `ghcr.io/<owner>/url-shortener-microservice` on every push to `main`.

To pull the published image directly:

```bash
docker pull ghcr.io/varunraj004/url-shortener-microservice:latest
```
