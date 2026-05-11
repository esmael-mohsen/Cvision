# CVision Route Map

This document defines the active browser routes and access boundaries implemented in the current frontend.

## Access Levels

- Public: Accessible without authentication.
- Guest-only: Intended for signed-out users. Authenticated users are redirected to `/index.html`.
- Authenticated user: Requires an active session.
- Admin: Requires an active session with `profiles.role = 'admin'`.

## Canonical Top-Level Routes

| Route | Purpose | Access |
|---|---|---|
| / | Public welcome landing page | Public |
| /index.html | Public welcome landing page | Public |
| /signup.html | User registration | Guest-only |
| /login.html | User login | Guest-only |
| /verify.html | Email verification guidance page | Public |
| /admin-login.html | Admin login entry | Public |
| /jobs.html | Candidate jobs page | Authenticated user |
| /apply.html | Candidate apply page | Authenticated user |
| /applications.html | Candidate applications list | Authenticated user |
| /profile.html | Candidate profile page | Authenticated user |
| /jobs/* | Candidate jobs sub-routes | Authenticated user |
| /apply/* | Candidate apply sub-routes | Authenticated user |
| /applications/* | Candidate applications sub-routes | Authenticated user |
| /profile/* | Candidate profile sub-routes | Authenticated user |
| /admin | Admin area root | Admin |
| /admin/* | Admin area routes | Admin |

## Guard Behavior

- Unauthenticated access to candidate protected routes redirects to `/login.html`.
- Any `/admin` or `/admin/*` route:
	- redirects unauthenticated users to `/login.html`.
	- redirects authenticated non-admin users to `/index.html`.
- `/login.html` and `/signup.html` are guest-only and redirect authenticated users to `/index.html`.
- `/admin-login.html` is a public route, but completion of admin login flow is role-enforced in page logic.

## Fallback Behavior

- Unresolved routes are currently configured to redirect to `/index.html` unless 404 mode is explicitly enabled in router configuration.

## Data Access Alignment

The route map is aligned with RLS policies:

- `profiles`: users can read/update their own profile, admins can read all.
- `jobs`: authenticated users can read, admins can create/update/delete.
- `applications`: users can read their own and create their own; admins can read/update all.

This keeps browser-level route protection and database-level authorization consistent.