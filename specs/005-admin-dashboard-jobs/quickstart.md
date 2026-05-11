# Quickstart: Admin Dashboard and Jobs Management

## 1. Local Testing Setup

### 1.1 Prerequisites
1. **Supabase Local Services**: You must have a functional `.env` with Supabase bindings (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) or run `npx supabase start`.
2. **Current Database State:** Ensure you have run migrations from Phase `004` (Applications Table).

### 1.2 Running the Application
Start the Vite development engine:
```bash
npm install -g vite
npx vite start
# Verify it's on localhost:5173
```

### 1.3 Testing Data Models (Local Migration)
You need to append a new column safely to `jobs`.
```bash
npx supabase migration new add_soft_delete_to_jobs
# Write ALTER TABLE jobs ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true;
npx supabase db reset
```

## 2. Access Scenarios (RBAC)

**Admin Role Verification:**
The dashboard relies on Role-Based Access Control logic within Supabase Auth.
- Create a test admin user (e.g., `admin@cvision.local`).
- Manually assign the custom claim or role flag for 'admin'.
- Log in through standard authentication, ensuring routing to `/admin-dashboard.html` succeeds.

**Candidate Role (Negative Path):**
- Login as standard non-admin account.
- Attempt to manually navigate to `/admin-dashboard.html`.
- Observe automatic redirect to `/jobs.html`.

## 3. Creating Demo Data (Seed)
For dashboard testing:
1. Create 5 sample `jobs` in the Supabase management panel.
2. Generate 10 mock `applications` attached to a subset of `jobs`.
3. Set one `job`'s `is_active` to `false` and verify it disappears from `/jobs.html` but remains visible in `/admin-dashboard.html` alongside its applications.