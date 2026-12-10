# PawsConnect

> **Adopt. Don't Buy.** — Free pet rehoming and adoption starting in **Mangaluru**.

## Tech Stack

- **Monorepo:** `pnpm` workspaces (`apps/web`, `apps/api`, `packages/shared`)
- **Frontend (`apps/web`):** React 18, TypeScript, Vite, React Router, TanStack Query, Tailwind CSS, PWA (`vite-plugin-pwa`)
- **Backend (`apps/api`):** NestJS, TypeScript, Prisma ORM, Sharp (WebP resize on upload)
- **Database & Storage:** PostgreSQL (Supabase free tier) + Supabase Storage (local filesystem fallback in dev)
- **Validation (`packages/shared`):** Zod schemas, price-blocking rules & shared types
- **Tests:** Jest + Supertest (`apps/api`), Vitest + React Testing Library (`apps/web`, `packages/shared`)

## Local Setup

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   cp .env.example apps/api/.env
   ```
   Fill in `DATABASE_URL` and `DIRECT_URL` from your Supabase project (or local PostgreSQL).

3. **Generate Prisma client & run migrations:**
   ```bash
   pnpm db:generate
   pnpm db:migrate
   ```

4. **Start frontend + backend in parallel:**
   ```bash
   pnpm dev
   ```
   - Web: `http://localhost:5173`
   - API: `http://localhost:3001/api/v1`
   - In local dev (`OTP_PROVIDER=console`), OTP codes are printed to the API server console.

5. **Run all checks:**
   ```bash
   pnpm lint
   pnpm typecheck
   pnpm test
   pnpm build
   ```

## Free-Tier Deployment Guide

- **Database & Photo Storage (Supabase Free Tier):**
  1. Create a Supabase project and copy the Connection Pooler string (`DATABASE_URL`) and Direct connection string (`DIRECT_URL`).
  2. Create a public Storage bucket named `pet-photos`.
  3. Run `pnpm db:migrate` against your Supabase database.
- **API (`apps/api` on Render):**
  - Build command: `pnpm install --frozen-lockfile --prod=false && pnpm --filter @pawsconnect/shared build && pnpm --filter @pawsconnect/api db:generate && pnpm --filter @pawsconnect/api build`
  - Start command: `node apps/api/dist/main.js`
  - Set `NODE_ENV=production`, `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `WEB_ORIGIN`, `OTP_PROVIDER=resend`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `STORAGE_PROVIDER=supabase`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET=pet-photos`.
- **Web (`apps/web` on Vercel or Netlify):**
  - Build command: `pnpm --filter @pawsconnect/shared build && pnpm --filter @pawsconnect/web build`
  - Output directory: `apps/web/dist`
  - Set `VITE_API_URL=https://<your-render-api>/api/v1` (SPA fallback files `vercel.json` and `public/_redirects` are already included).
