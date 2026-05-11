# Demo Script: Phase 10 Testing, Stabilization, and Demo Readiness

## Objective

Deliver a stable, under-10-minute walkthrough of the MVP using pre-seeded data, covering applicant flow, admin flow, and key edge-case safeguards.

## Prerequisites

1. Reset database and seed demo data:
   - `supabase db reset --yes`
2. Ensure environment values are set:
   - `USE_MOCK_AI=true` for baseline demo
   - Optional: switch to `USE_MOCK_AI=false` for remote adapter verification
3. Start frontend:
   - `cd src && npm run dev`
4. Confirm seeded accounts exist:
   - Admin: `admin@cvision.local`
   - Applicant: `candidate.one@cvision.local`

## Act I: Applicant Journey (Target: 3 minutes)

1. Sign in as applicant.
2. Browse jobs list and open a job details page.
3. Submit an application with a valid PDF CV (< 5MB).
4. Open applicant status view and confirm application presence.

Success signal:
- Applicant can complete the full flow without UI errors.

## Act II: Admin Journey (Target: 4 minutes)

1. Sign in as admin.
2. Open users and applications lists; verify seeded entities are visible.
3. Perform one job update operation (edit title/description).
4. Trigger AI analysis on a pending application.
5. Open application details and verify stable rendered output.

Success signal:
- Admin pages remain responsive and analysis state is coherent.

## Act III: Edge Cases (Target: 2 minutes)

1. Attempt duplicate application submission for same user/job.
2. Attempt CV upload with file > 5MB.
3. Access admin route as non-admin user.
4. Simulate slow AI response and verify soft-failure UI handling.

Success signal:
- All edge cases are handled gracefully with clear feedback.

## Timing Budget

- Act I: 3 minutes
- Act II: 4 minutes
- Act III: 2 minutes
- Buffer/transition: 1 minute
- Total: 10 minutes

## Rehearsal Log

- Date: 2026-04-12
- Status: Partially validated (frontend smoke checks passed)
- Notes: Script ordered from highest-value flow to resilience checks for stable stakeholder demonstration.
- Build check: `cd src; npm run build` passed.
- Runtime check: `cd src; npm run dev` started Vite at `http://localhost:5175/`.
- Blocker: `supabase db reset --yes` is blocked until Docker Desktop is installed/running.
- Retry evidence: `supabase db reset --yes` fails with Docker engine pipe unavailable (`//./pipe/docker_engine`) and suggests Docker Desktop installation.
