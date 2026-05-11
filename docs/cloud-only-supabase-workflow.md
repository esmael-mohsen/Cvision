# Cloud-Only Supabase Workflow

This repository is configured for hosted Supabase only.

## Rules

- Do not run Docker for Supabase.
- Do not run `supabase start`.
- Do not run `supabase db reset`.
- Use hosted project credentials and hosted database migrations only.

## One-Time Setup

1. Install Supabase CLI.
2. Authenticate CLI:
   - `supabase login`
3. Link repository to hosted project:
   - `supabase link --project-ref <your-project-ref>`

## Database Migration Flow (Hosted)

1. Add or update SQL files in `supabase/migrations/`.
2. Push migrations to hosted project:
   - `supabase db push`
3. Validate in Dashboard:
   - Database -> Tables
   - Database -> Policies
   - Storage -> Buckets

Alternative: run migration SQL manually in Supabase Dashboard -> SQL Editor.

## Frontend Environment

Set these in `.env`:

- `SUPABASE_URL=https://<your-project-ref>.supabase.co`
- `SUPABASE_ANON_KEY=<your-anon-key>`

AI processing mode (Mock vs. Real AI) is configured via **Supabase Edge Function secrets** (not frontend `.env`).
See `docs/ai-api-integration.md` for `USE_MOCK_AI`, `AI_API_BASE_URL`, and `AI_API_TOKEN`.

## Run Frontend

From `src/`:

1. `npm install`
2. `npm run dev`

The app uses the hosted Supabase URL and anon key via the client in `src/src/lib/supabaseClient.js`.