# Phase 1: Quickstart

## Getting Started: Feature 002-auth-access-control

This guide outlines how to initialize, test, and develop the Authentication and Access Control feature for the CVision MVP.

### Prerequisites

* Node.js v16+
* Supabase CLI (if testing against remote/local). The repo uses Cloud-Only workflow, so you must link to a hosted project.

### 1. Database Setup / Migrations

Before engaging the front-end features, apply the authentication triggers.

```bash
# Push migrations to the linked hosted Supabase App
supabase db push
```

If testing locally or needing an admin user seeded, run the seed file if defined:

```bash
# Optional manual DB query via SQL Editor in Supabase Dashboard
INSERT INTO auth.users (id, email, password) VALUES ('admin-uuid-here', 'admin@cvision.com', 'secure_pass');
UPDATE public.profiles SET role = 'admin' WHERE id = 'admin-uuid-here';
```

### 2. Running the Client

Ensure you have your environment variables set correctly in `src/.env`.

```bash
# .env
SUPABASE_URL=https://<your-project-ref>.supabase.co
SUPABASE_ANON_KEY=<your-anon-key>
```

Navigate to the frontend folder and start the dev server:

```bash
cd src
npm install
npm run dev
```

### 3. Testing Authentication & Guards

To verify the route guards:
1. Navigate to `/signup.html` and register a new standard user.
2. Confirm the user is redirected to the "Verify Email" page.
3. Access the confirmation link (either through email service or simulated via Supabase dashboard).
4. Log in at `/login.html`.
5. Try to force-navigate to `/admin/dashboard.html` (or equivalent admin route) and verify the bounce-back to a generic user route or home.
6. Try to access `/admin/login.html` with standard credentials to test admin denial logic. (Or standard login failure with admin credentials if segregated at that level).
7. Ensure users can successfully log out.