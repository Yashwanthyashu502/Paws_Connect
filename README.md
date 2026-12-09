# PawsConnect

> **Adopt. Don't Buy.** — Free pet rehoming and adoption starting in **Mangaluru**.

## Tech Stack

- **Monorepo:** `pnpm` workspaces (`apps/web`, `apps/api`, `packages/shared`)
- **Frontend (`apps/web`):** React 18, TypeScript, Vite, React Router, TanStack Query, Tailwind CSS, PWA (`vite-plugin-pwa`)
- **Backend (`apps/api`):** NestJS, TypeScript, Prisma ORM
- **Database & Storage:** PostgreSQL (Supabase free tier) + Supabase Storage (local filesystem fallback in dev)
- **Validation (`packages/shared`):** Zod schemas & shared types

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
   Fill in `DATABASE_URL` and `DIRECT_URL` from your Supabase project (or local PostgreSQL instance).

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

5. **Run checks:**
   ```bash
   pnpm lint
   pnpm typecheck
   pnpm test
   pnpm build
   ```
