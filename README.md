# AgriSetu AI

AI-powered perishable supply-chain risk platform. It predicts spoilage risk for
inventory batches, prioritizes shipments, raises alerts, and gives farmers,
warehouse managers, distributors, retailers, and cloud kitchens a live command
center over their cold chain.

**Live demo:** https://agrisetu-medm.onrender.com

> The demo runs on Render's free tier, so it spins down after ~15 minutes of
> inactivity — the first request after idle time can take 30-60 seconds to
> wake it back up. That's normal, just wait for it.

---

## Table of contents

- [Authentication](#authentication) — how login works and demo credentials
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Running locally](#running-locally)
- [Deployment](#deployment)
- [Features](#features)
- [License](#license)

---

## Authentication

The app uses **JWT-based authentication**. There's no third-party login
(Google/GitHub sign-in etc.) — accounts are created directly in this app via
email + password.

### How it works
1. **Register** (`POST /api/auth/register`) or **Login**
   (`POST /api/auth/login`) with an email, password, and (on register) a role.
2. The server verifies the password (hashed with bcrypt) and returns a signed
   JWT.
3. The frontend stores that token in the browser's `localStorage` and attaches
   it as `Authorization: Bearer <token>` on every subsequent API request
   (handled automatically — see `artifacts/agrisetu-ai/src/lib/auth.ts`).
4. Every route except `/api/auth/*` and `/api/health` requires a valid token
   (`requireAuth` middleware).

### Roles
Each account has exactly one role, which controls what they see/can do in the
UI:
`admin`, `farmer`, `warehouse_manager`, `distributor`, `retailer`,
`cloud_kitchen`.

### Demo accounts (seeded data)
If you've run the seed script (see [Running locally](#running-locally)), these
accounts already exist and are ready to log in with on the live demo:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@agrisetu.ai` | `password123` |
| Farmer | `farmer@agrisetu.ai` | `password123` |
| Warehouse Manager | `warehouse@agrisetu.ai` | `password123` |
| Distributor | `distributor@agrisetu.ai` | `password123` |
| Retailer | `retailer@agrisetu.ai` | `password123` |
| Cloud Kitchen | `kitchen@agrisetu.ai` | `password123` |

> **Security note:** these are demo credentials meant for evaluation only.
> If you're deploying this for real use, change these passwords (or delete
> the seed accounts) before sharing the link with anyone else, since anyone
> who reads this README can log in with them otherwise.

### Creating a new account
Anyone can self-register from the app's sign-up page by choosing a role,
email, and password — no invite or admin approval is required by default.

---

## Tech stack

- **Monorepo**: pnpm workspaces, Node.js 24, TypeScript 5.9
- **API**: Express 5 (`artifacts/api-server`) — JWT auth via `jsonwebtoken` +
  `bcryptjs`
- **Database**: PostgreSQL + Drizzle ORM (`lib/db`)
- **Validation**: Zod, `drizzle-zod`
- **API codegen**: Orval — generates typed fetch hooks + Zod schemas from
  `lib/api-spec/openapi.yaml` into `lib/api-client-react` / `lib/api-zod`
- **Frontend**: React + Vite (`artifacts/agrisetu-ai`), TanStack Query,
  Recharts, shadcn/ui, wouter routing
- **Build**: esbuild (backend), Vite (frontend)

## Project structure

```
artifacts/
  api-server/       Express API — routes, auth, risk engine, seed script
  agrisetu-ai/      React/Vite frontend — pages, components
lib/
  db/               Drizzle schema + Postgres connection
  api-spec/         OpenAPI source of truth (openapi.yaml)
  api-zod/          Generated Zod schemas (from api-spec)
  api-client-react/ Generated typed fetch hooks (from api-spec)
```

Where things live:
- `lib/api-spec/openapi.yaml` — source of truth for all API contracts.
  Regenerate hooks/schemas after editing (`pnpm --filter @workspace/api-spec run codegen`).
- `lib/db/src/schema/` — Drizzle tables: users, products, warehouses, batches,
  shipments, alerts, reports, orders, notifications, auditLogs.
- `artifacts/api-server/src/routes/` — one router per resource, all behind
  `requireAuth` except `/auth/*` and `/health`.
- `artifacts/api-server/src/lib/riskEngine.ts` — the spoilage-risk scoring
  logic. It's a deterministic rule-based scorer (not a trained ML model): it
  weighs temperature/humidity deviation, shelf-life-consumed ratio, and
  transit/delay/distance factors into a 0-100 risk score.
- `artifacts/agrisetu-ai/src/pages/` — one page per route.
- `artifacts/agrisetu-ai/src/lib/auth.ts` — localStorage JWT storage, wires
  the token into every generated API hook automatically.

## Running locally

Prerequisites: Node.js 24, pnpm 10.x (`corepack enable && corepack prepare pnpm@10.33.4 --activate`),
and a Postgres database (a free one from [neon.tech](https://neon.tech) works
fine).

```bash
# 1. Install dependencies
pnpm install

# 2. Set required env vars (create a .env or export directly)
export DATABASE_URL="postgresql://..."       # your Postgres connection string
export SESSION_SECRET="some-long-random-string"  # signs JWTs

# 3. Create the database schema
pnpm --filter @workspace/db run push

# 4. (Optional) Seed demo users/products/warehouses/batches/etc.
pnpm dlx tsx artifacts/api-server/src/seed.ts

# 5. Run the API (port 8080, proxied at /api)
pnpm --filter @workspace/api-server run dev

# 6. In a separate terminal, run the frontend (Vite)
pnpm --filter @workspace/agrisetu-ai run dev
```

Other useful commands:
```bash
pnpm run typecheck   # full typecheck across all packages
pnpm run build       # typecheck + build all packages
pnpm --filter @workspace/api-spec run codegen   # regenerate API hooks/Zod schemas
```

## Deployment

See [`DEPLOY.md`](./DEPLOY.md) for full step-by-step instructions to deploy
this for free using **Render** (hosting) + **Neon** (Postgres) — a single
service serves both the API and the built frontend, so there's no CORS setup
or second host needed.

## Features

- **Auth**: register/login (JWT), 6 roles (see [Authentication](#authentication))
- **Dashboard**: KPIs (inventory, risk buckets, today's shipments, revenue
  saved, waste prevented, prediction accuracy), risk distribution, 7-day
  spoilage forecast, warehouse health, category breakdown, delivery priority
  queue
- **Inventory (batches)**: CRUD, CSV import/export, XLSX export, QR code
  generation, on-demand risk re-prediction
- **Warehouses, Shipments** (with computed priority score), **Orders**,
  **Alerts** (read/delete), **Reports** (generate + export), **Notifications**,
  **Audit log**
- **Architecture page** documenting the platform's design

## License

MIT
