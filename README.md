# Lionstar

Progressive web app for co-owners of the boat **Lionstar**: shared calendar, Tuesday Duck Dodge guest signup (with owner approval), skipper assignment, photo gallery, and a satirical ban ledger.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS v4
- Supabase (Auth, Postgres, Storage)
- PWA via `@ducanh2912/next-pwa`

## Features

| Area | Behavior |
|---|---|
| Calendar | Public view; owners create/delete boat bookings (blocked on Duck Dodge days) |
| Duck Dodge | Tuesday races with official themes; boat reserved on those days; owners RSVP going/not going |
| Skipper | Manual assignment per race night; counts track past nights per owner |
| Guest signup | No account; opens two weeks before each Tuesday race; soft 8 / hard 10 occupied seats (approved guests + owners going); pending requests do not hold a seat |
| Photos | Public gallery; anyone can upload; guest posts need owner approval |
| Ban list | Public, satirical; owners can add/remove |
| PWA | Installable; offline fallback page |

## Setup

### 1. Install

```bash
npm install
cp .env.example .env.local
```

### 2. Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. Put the project URL and anon key in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

3. In the SQL editor, run migrations in order:
   - [`supabase/migrations/001_initial.sql`](supabase/migrations/001_initial.sql) (fresh projects)
   - [`supabase/migrations/002_add_theme.sql`](supabase/migrations/002_add_theme.sql) if needed
   - [`supabase/migrations/003_manual_skipper.sql`](supabase/migrations/003_manual_skipper.sql) if you already ran an older schema with rotation
   - [`supabase/migrations/004_ban_image.sql`](supabase/migrations/004_ban_image.sql) for ban-list photos
   - [`supabase/migrations/006_photo_approval.sql`](supabase/migrations/006_photo_approval.sql) for guest photo approval
   - [`supabase/migrations/007_owner_rsvp.sql`](supabase/migrations/007_owner_rsvp.sql) for owner Duck Dodge participation
   - [`supabase/migrations/008_occupied_capacity.sql`](supabase/migrations/008_occupied_capacity.sql) so pending requests no longer hold seats
4. Authentication → Users: create four owner accounts (email/password), e.g.:
   - `vamshi@…`, `doug@…`, `erik@…`, `logan@…`
5. Insert owners (replace UUIDs with the auth user ids):

```sql
insert into public.owners (id, name, email) values
  ('UUID-VAMSHI', 'Vamshi', 'vamshi@example.com'),
  ('UUID-DOUG', 'Doug', 'doug@example.com'),
  ('UUID-ERIK', 'Erik', 'erik@example.com'),
  ('UUID-LOGAN', 'Logan', 'logan@example.com');
```

6. Optionally run [`supabase/seed.sql`](supabase/seed.sql) for starter ban-list entries.

### 3. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 4. Owner workflow

1. Sign in at `/login`.
2. Open `/owners` → **Sync Duck Dodge schedule** to load themes.
3. Assign a skipper per race from the dropdown (where available).
4. On `/duck-dodge`, mark **Going** or **Not going** for each race night.
5. Approve guest requests; upload photos at `/photos`.
6. Change your password under **Account** on `/owners`.

## Renaming the boat

Change `BOAT_NAME` in [`src/lib/config.ts`](src/lib/config.ts).

## Deploy (Vercel)

### 1. Push to GitHub

Repo: `https://github.com/varugonda/lionstar` (already on `main`).

### 2. Import on Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import the `lionstar` repo.
2. Framework preset: **Next.js** (auto-detected).
3. Add environment variables (Production + Preview):

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon/public key |

4. Deploy.

Or from this repo with the CLI:

```bash
npx vercel          # preview
npx vercel --prod   # production
```

(CLI will prompt to link the project and can pull env from `.env.local` if you choose.)

### 3. Point Supabase at your Vercel URL

In **Supabase → Authentication → URL configuration**:

- **Site URL:** `https://YOUR-APP.vercel.app` (or your custom domain)
- **Redirect URLs:** add `https://YOUR-APP.vercel.app/**` and `http://localhost:3000/**`

### 4. Smoke-check after deploy

- `/` loads without the “Supabase is not configured” banner
- `/login` works for an owner
- `/owners` → Sync Duck Dodge schedule
- Guest `/signup` submits a pending request

Database/auth/storage stay on Supabase; Vercel only hosts the Next.js app.
