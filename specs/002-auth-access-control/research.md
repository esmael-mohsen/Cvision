# Phase 0: Research

## Needs Clarification Resolution

### 1. Routing Strategy in Vanilla JS
*  **Decision**: Implement extremely lightweight client-side Hash or Path routing in plain JS, wrapped with navigation guards that intercept requests prior to view rendering.
*  **Rationale**: Since this is a Vanilla JS MVP not relying on React/Vue, we want to keep it simple. History API with custom routing script lets us define protected path arrays (`['/jobs', '/apply']`) and admin path arrays (`['/admin']`). When `window.location.pathname` changes, a central router checks `getCurrentUser()` from Supabase:
    *  If path is in protected routes and user is null -> redirect to `/login`.
    *  If path is in admin routes and user has standard role -> redirect home.
    *  If path is logged-in only (e.g. `/signup`, `/login`) and user exists -> redirect to dashboard.
*  **Alternatives considered**: Hash-based routing (`window.location.hash`); dismissed since History API (`pushState`) gives cleaner URLs. Using an external vanilla routing library (like Navigo); dismissed to minimize dependencies and keep the integration with Supabase Auth strictly in our control.

### 2. Testing Approach for Auth States
*  **Decision**: Use manual E2E browser testing combined with unit tests for the routing/guard logic via a framework like Jest/Vitest if introduced, otherwise rely on robust E2E testing (Playwright/Cypress for phase 3).
*  **Rationale**: Since the spec demands "MVP Scope" and we're heavily dependent on Supabase's hosted auth, unit testing Supabase internal states isn't valuable. Testing the routes manually through the scenarios in the spec is the simplest path forward.
*  **Alternatives considered**: Introduce Vitest for unit tests; deferred if E2E is prioritized.

### 3. Role Segregation Implementation
*  **Decision**: Store user roles in the `public.profiles` table (linked to `auth.users` via trigger) or use Supabase Auth Custom Claims. Given standard Supabase patterns, using a secure `profiles` table synced via DB trigger, along with a custom JWT claim or RLS policies, is the standard. Let's rely on DB triggers + RLS for the user vs. admin boundaries to prevent data access. On the frontend, fetch the `role` from the `profiles` table on login and store it securely or rely on session data.
*  **Rationale**: Aligning with Supabase best practices ("Security by Default") and keeping roles in the DB enforces it strongly via RLS.
*  **Alternatives considered**: Storing roles entirely in `auth.users` raw_app_meta_data; feasible but `profiles` table offers better domain context combining it with name/info later.