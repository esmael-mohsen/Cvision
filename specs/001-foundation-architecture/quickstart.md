# Quickstart: Cloud-Only Supabase Setup

This project uses hosted Supabase only. Do not use local Supabase containers.

## Steps

1. Configure environment values
   - Copy `.env.example` to `.env`.
   - Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` to your hosted project values.

2. Authenticate Supabase CLI
   - Run `supabase login`.

3. Link this repo to your hosted project
   - Run `supabase link --project-ref <your-project-ref>` from repository root.

4. Apply migrations to hosted database
   - Run `supabase db push`.
   - Alternative for manual flow: open Supabase Dashboard -> SQL Editor and run migration SQL from `supabase/migrations/` in order.

5. Validate storage and policies in cloud
   - Confirm bucket `resumes` exists in Dashboard -> Storage.
   - Confirm RLS policies are present in Dashboard -> Database -> Policies.

6. Start frontend app
   - Run `npm install` inside `src/`.
   - Run `npm run dev` inside `src/`.

Reference: see `docs/cloud-only-supabase-workflow.md` for the full developer workflow.
