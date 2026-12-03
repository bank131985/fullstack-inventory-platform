# Stockroom — Full-Stack Inventory Platform

Personal engineering portfolio / learning project using synthetic data. A responsive inventory workspace with a NestJS REST API and PostgreSQL ledger. It is not a production system or prior employer's code.

## Stack

Next.js 16 · React 19 · TypeScript · NestJS 11 · TypeORM · PostgreSQL 16 · JWT · Swagger · Jest · Docker Compose · GitHub Actions.

## Features

- Admin creates products and records inbound/outbound stock movements; viewer has read-only access.
- Dashboard, low-stock indicators, paginated catalog search, latest movement history.
- Atomic stock adjustment and append-only application ledger, pessimistic row locks, unique request IDs, replay/conflict handling, database CHECK constraints.
- DTO validation, scoped authorization and explicit TypeORM migration (`synchronize: false`).
- Unit and PostgreSQL concurrency integration tests; independent API/web build jobs.

## Run locally

Requires Docker Compose. Copy `.env.example` to `.env`, replace all placeholder secrets/passwords (JWT secret: use `openssl rand -hex 32`; demo passwords: at least 12 characters). Do not expose this development stack to the internet.

```bash
cp .env.example .env
# edit .env before continuing
docker compose up --build -d
docker compose logs api
# after migrations complete:
docker compose exec api npm run seed
```

Open http://localhost:3000. Sign in as `admin@example.test` or `viewer@example.test` with your configured demo passwords. Demo seed does not reset stock or rotate passwords. Add an inbound movement to initialize stock; stock starts at zero. API documentation: http://localhost:4000/docs. Health: http://localhost:4000/api/health.

## Test

Use a disposable database whose name ends in `_test`; integration tests truncate tables.

```bash
docker compose exec db sh -c 'createdb -U "$POSTGRES_USER" inventory_test'
docker compose run --rm -e POSTGRES_DB=inventory_test -e RUN_DB_TESTS=true api npm test
```

Skip `createdb` if it already exists. Without `RUN_DB_TESTS=true`, integration tests are intentionally skipped. The CI workflow builds both apps and enables DB integration tests with a temporary service.

## Architecture

```mermaid
flowchart LR
  Browser[Next.js client] -->|JWT bearer / REST| API[NestJS API]
  API --> Guard[JWT and role guards]
  Guard --> Service[Inventory service]
  Service -->|TypeORM transaction / row locks| DB[(PostgreSQL)]
  DB --- Ledger[Movement ledger + constraints]
```

See [architecture and trade-offs](docs/architecture.md) and [API contract](docs/api.md).

## Verification and limitations

This is an AI-assisted portfolio starter to review, run and extend yourself. TypeScript transpilation/syntax checks and four isolated stock arithmetic assertions passed; JSON/YAML syntax also checked. These are not a full TypeScript type check or Jest run. The npm registry was unreachable in the authoring environment, so runtime builds, Jest, Docker, PostgreSQL integration and browser behavior have not yet been verified. Package ranges are intentional until dependency resolution is available: run `npm install` in both apps, review audits, commit generated lockfiles, then use `npm ci` in CI and Docker. No production deployment, payment, multi-warehouse support, full audit RBAC, external SSO, password recovery, rate limiting, token refresh, E2E browser tests or load tests. JWT is held in browser memory (refresh signs out); use HTTPS and hardened authentication before deployment. Demo passwords are environment supplied; no real credentials are included. No license selected.
