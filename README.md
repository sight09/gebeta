# GEBETA (ገበታ) — Ethiopian Gaming & Esports Network

**PLAY. CONNECT. GROW.**

GEBETA is a production-oriented platform built to connect Ethiopia's gaming ecosystem: gamers, physical gaming zones, esports organizations, tournaments, communities, and Ethiopian game developers.

---

## Architecture Overview

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
- **Backend & Database:** Supabase (PostgreSQL, Row Level Security, Supabase Auth, Supabase Storage)
- **Maps:** OpenStreetMap + Leaflet (`src/components/maps/ZonesMap.tsx`)
- **Forms & Validation:** React Hook Form + Zod (`src/lib/validation/schemas.ts`)
- **Icons:** Lucide React

### Five Connected Pillars
1. **Gaming Zone Discovery (`/zones`, `/zones/[slug]`):** Verified facilities, hardware specs, available games, hours, OpenStreetMap location pins, and manual booking requests.
2. **Gamer Network (`/gamers/[username]`, `/dashboard/gamer`):** Profiles, favorite games, interests, achievements, connections, and privacy protections for younger users (`is_minor`).
3. **Esports & Tournaments (`/tournaments`, `/tournaments/[slug]`):** Online/physical/hybrid competitions, player/team registrations, organizer schedules, and verified match results.
4. **Communities & Organizations (`/communities`, `/communities/[slug]`, `/organizations/[slug]`):** Player groups, clubs, teams, and admin-verified organizations.
5. **Ethiopian Game Discovery (`/games`, `/games/[slug]`):** Showcase and submission workflow for Ethiopian game developers.

---

## Official Brand Assets

Place your official attached GEBETA logo assets in `public/brand/`:
- `public/brand/gebeta-logo.png` (or update `GEBETA_LOGO_PATHS` in `src/components/brand/GebetaLogo.tsx`)
- `public/brand/gebeta-icon.png` (square icon / favicon crop)

Currently, vector placeholder assets (`public/brand/gebeta-logo.svg` and `public/brand/gebeta-icon.svg`) are active so the UI renders cleanly without broken images until the exact raster attachment is added.

---

## Local Setup Instructions

### Option A: Instant Local Demo Mode (No Supabase Required)
A local `.env.local` with `GEBETA_DEMO_MODE="true"` lets you test all 5 roles, mock quick-login on `/login`, bookings, tournaments, communities, Ethiopian games, and admin moderation locally with sample `[DEMO]` records:
```bash
npm install
npm run dev
```
Open `http://localhost:3000/login` and click any of the **Local Demo Quick-Login** buttons. Demo mode is **automatically disabled** in production builds (`NODE_ENV=production`).

### Option B: Full Supabase Backend Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Supabase project credentials:
   ```bash
   cp .env.example .env.local
   ```
   Required variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only, never expose in `NEXT_PUBLIC_*`)

3. **Run PostgreSQL migrations in Supabase:**
   Apply the SQL migrations in order via Supabase Dashboard SQL Editor or Supabase CLI (`supabase db push`):
   1. `supabase/migrations/0001_initial_schema.sql`
   2. `supabase/migrations/0002_rls_policies.sql`
   3. `supabase/migrations/0003_triggers_and_functions.sql`

   *(Optional for local dev only: review `supabase/seed.sql` — never run sample data in production.)*

4. **Promote your first Administrator:**
   Sign up normally via `/register`, then promote your account in Supabase SQL Editor:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE username = 'your_username';
   ```

5. **Run the development server:**
   ```bash
   npm run dev
   ```

---

## Verification & Testing

- Typecheck: `npm run typecheck`
- Lint: `npm run lint`
- Unit tests: `npm run test`
- Production build: `npm run build`

---

## Deployment (Vercel + Supabase)

1. Provision a Supabase project and run all 3 migrations in `supabase/migrations/`.
2. In Supabase Auth URL Configuration, add your Vercel domain and `https://your-domain.com/auth/callback` to Redirect URLs.
3. Import this repository into Vercel and configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_APP_URL`.
4. Deploy. Vercel automatically builds Next.js App Router routes and security headers configured in `next.config.ts`.

---

## Known Limitations & Next Priorities

- **Known Limitations:**
  - In-memory rate limiting (`src/lib/rate-limit.ts`) resets per serverless instance; for high-traffic production, upgrade to Upstash Redis rate limiting.
  - Real-time equipment seat availability is intentionally omitted until partner facilities integrate live POS/seat telemetry; bookings use manual owner confirmation.
  - Email/SMS notifications beyond Supabase Auth emails require configuring an external provider (e.g., Resend or AfroMessage) when ready.
- **Recommended Next Development Priorities:**
  1. Drop the exact official GEBETA logo PNG/icon files into `public/brand/` and point `GEBETA_LOGO_PATHS` to them.
  2. Connect a staging Supabase project and run end-to-end tests with real accounts across all 5 roles.
  3. Onboard the initial 5 pilot gaming zones and run a closed beta tournament to validate booking & bracket workflows.
