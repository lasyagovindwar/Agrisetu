# Deploying AgriSetu AI for free (outside Replit)

This app is a pnpm monorepo: an Express API (`artifacts/api-server`), a Postgres+Drizzle
DB layer (`lib/db`), and a Vite/React frontend (`artifacts/agrisetu-ai`). The cheapest,
lowest-hassle way to run it for free is **one Render web service + one Neon Postgres
database**. The API server now also serves the built frontend directly (see the change
in `artifacts/api-server/src/app.ts`), so you don't need a second host or any CORS setup.

## 1. Push this project to GitHub
Create a new repo and push the whole folder (this zip's contents) to it. Render and
Neon both work off a GitHub repo.

## 2. Free Postgres database (Neon)
1. Go to https://neon.tech → sign up free → "New Project".
2. Copy the connection string it gives you (starts with `postgresql://...`). Use the
   **pooled** connection string if offered — better for a small always-on service.
3. Keep this string handy, you'll paste it into Render as `DATABASE_URL`.

## 3. Free web service (Render)
1. Go to https://render.com → sign up free → "New +" → "Web Service" → connect your
   GitHub repo.
2. Settings:
   - **Runtime**: Node
   - **Build Command**:
     ```
     corepack enable && corepack prepare pnpm@latest --activate && pnpm install --frozen-lockfile && PORT=3000 BASE_PATH=/ pnpm --filter @workspace/agrisetu-ai run build && pnpm --filter @workspace/api-server run build
     ```
   - **Start Command**:
     ```
     node --enable-source-maps artifacts/api-server/dist/index.mjs
     ```
   - **Instance type**: Free
3. Environment variables (Render → your service → Environment):
   - `DATABASE_URL` = the Neon connection string from step 2
   - `SESSION_SECRET` = any long random string (e.g. generate with
     `openssl rand -base64 48`)
   - `NODE_VERSION` = `24` (matches what the project was built with)
   - Render sets `PORT` itself at runtime — don't set it manually, the server reads it.
4. Click **Create Web Service**. First deploy takes a few minutes (installs deps,
   builds both packages).

Note: Render's free tier spins the service down after ~15 minutes of no traffic and
takes 30-60s to wake back up on the next request. That's the trade-off for $0/month.

## 4. Create the DB schema (one-time)
From your own machine, with the repo cloned and pnpm installed:
```bash
export DATABASE_URL="<your Neon connection string>"
pnpm install
pnpm --filter @workspace/db run push
```
This creates all the tables (users, products, batches, shipments, etc.) in Neon.

## 5. Seed demo data (optional, one-time)
Still with `DATABASE_URL` exported to the same Neon string:
```bash
pnpm exec tsx artifacts/api-server/src/seed.ts
```
This is a no-op if users already exist, so it's safe to re-run.

## 6. Done
Open the `.onrender.com` URL Render gives you — that's your live app, frontend and
API served from the same place, database on Neon, all on free tiers.

## If you'd rather split frontend and backend (e.g. frontend on Vercel/Netlify)
You can still do this instead of step 3:
- Deploy `artifacts/api-server` alone to Render (same build/start commands but drop the
  frontend build step).
- Deploy `artifacts/agrisetu-ai` as a static site to Netlify/Vercel/Cloudflare Pages
  (Build command: `pnpm --filter @workspace/agrisetu-ai run build` with `BASE_PATH=/`;
  Publish directory: `artifacts/agrisetu-ai/dist/public`).
- Add one line to `artifacts/agrisetu-ai/src/main.tsx` before the render call:
  ```ts
  import { setBaseUrl } from "@workspace/api-client-react";
  setBaseUrl(import.meta.env.VITE_API_BASE_URL ?? null);
  ```
  and set `VITE_API_BASE_URL` (e.g. `https://your-api.onrender.com`) as a build-time
  env var on the frontend host.
- The API already has `cors()` enabled with no restrictions, so this cross-origin setup
  works without further changes.

This is more moving parts for no real benefit here, so the single-service approach in
steps 1-6 is what's recommended.
