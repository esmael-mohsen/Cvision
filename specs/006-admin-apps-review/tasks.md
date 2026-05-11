# Detailed Implementation Tasks: Admin Users and Applications Review

**Feature Branch**: `006-admin-apps-review`
**Date**: 2026-04-10
**Spec**: [spec.md](./spec.md)
**Plan**: [plan.md](./plan.md)

## Status Overview

- **Overall Progress**: 21 / 21 tasks completed (100%)
- **Phases Completed**: 7 / 7 phases

## Phase 1: Setup & Foundation (Prerequisites)

**Goal**: Prepare the Vite rollup configuration and set up foundational service layer functions for querying profiles and applications.

- [x] T001 Register `admin-users.html`, `admin-applications.html`, and `admin-application-details.html` in `src/vite.config.js` rollup `input` options.
- [x] T002 Implement `getApplications` shared function in `src/src/services/admin-service.js` using `supabase.from("applications").select("*, profiles(*), jobs(*)")`.
- [x] T003 Implement `getProfiles` shared function in `src/src/services/admin-service.js` using `supabase.from("profiles").select("*").order("created_at")`.

## Phase 2: User Story 1 - Admin views applications list

**Goal**: Deliver the applications listing page with a dynamic job filter and graceful empty states.
**Independent Test**: Navigate to `/admin-applications.html` as an admin, observe a populated table including Candidate Name, Job Title, and Date, or a "No applications found" message if empty. Target filter dynamically updates the visible rows.

- [x] T004 [US1] Create `src/admin-applications.html` referencing the shared Tailwind CSS and providing the layout for the job filter dropdown and applications table.
- [x] T005 [US1] Create `src/src/admin/applications.js` to fetch all jobs (for the filter) and all applications (for the table), populating the UI dynamically.
- [x] T006 [US1] Implement empty state handling ("No applications found") and soft-delete/deleted-job fallback strings in `src/src/admin/applications.js`.
- [x] T007 [US1] Add role-based access control inside `src/src/admin/applications.js` using `getCurrentRole()` to redirect unauthorized users.

## Phase 3: User Story 2 - Admin reviews application details

**Goal**: Create a dedicated view for individual applications and allow admins to securely open the associated CV in a new browser tab.
**Independent Test**: Click an application row, navigate to `/admin-application-details.html?id=...`, see candidate info, click the CV link, and open the signed URL securely in a new tab.

- [x] T008 [US2] Create `src/admin-application-details.html` to display the specific application fields, candidate context, and a button for the CV document.
- [x] T009 [US2] Create `src/src/admin/application-details.js` parsing the `id` from the URL parameters to query and render specific application and profile data.
- [x] T010 [US2] Implement `supabase.storage.from("cvs").createSignedUrl(cv_file_url, 60)` in `src/src/admin/application-details.js` and bind it to open the CV in `_blank` target.
- [x] T011 [US2] Attach RBAC verification logic within `src/src/admin/application-details.js` to prevent non-admins from loading the screen.

## Phase 4: User Story 3 - Application view readiness for AI integration

**Goal**: Provide structural layout blocks within the application details view to reserve space for upcoming mock AI outputs.
**Independent Test**: Open the application details view and visually verify defined, empty segments specifically stating "Pending AI Analysis" or equivalent mocked boundaries for `match_score`, `predicted_level`, `strengths`, and `weaknesses`.

- [x] T012 [P] [US3] Add visual HTML placeholder cards for AI metrics (Match Score, Predicted Level, Strengths, Weaknesses, Ranking Score) to `src/admin-application-details.html`.

## Phase 5: User Story 4 - Admin views platform users

**Goal**: Securely list all registered platform users displaying DB ID, Name, Email, and Date, plus enable purely frontend string filtering.
**Independent Test**: Navigate to `/admin-users.html`, observe all registered users; typing a string into the search input instantly filters the visible rows by name or email.

- [x] T013 [P] [US4] Create `src/admin-users.html` with a search bar and a table defining columns for DB User ID, Name, Email, and Registration Date.
- [x] T014 [US4] Create `src/src/admin/users.js` fetching all profiles, rendering the table rows, and applying the text search/filter bar logic.
- [x] T015 [US4] Enforce role-based access verification in `src/src/admin/users.js` to block non-admins.

## Phase 6: Polish & Cross-Cutting Concerns

**Goal**: Finalize navigation links and verify global behaviors.

- [x] T016 Add links to Users (`/admin-users.html`) and Applications (`/admin-applications.html`) in the shared admin navigation sections of all existing admin HTML files.
- [x] T017 Verify unified Tailwind CSS `import "../style.css"` definitions are properly established across all new JS entry points (`users.js`, `applications.js`, `application-details.js`).

## Phase 7: Post-Release Hardening (Unification)

**Goal**: Consolidate application flow into one source of truth and complete professional admin status management.

- [x] T018 Canonicalize runtime application read/write flows to `job_applications` across candidate and admin services.
- [x] T019 Add inline admin status management controls (list/details) with normalized statuses (`APPLIED`, `PENDING`, `ACCEPTED`, `REJECTED`).
- [x] T020 Add migration `20260411000011_unify_job_applications_source.sql` for schema alignment, legacy backfill, and RLS policies on `job_applications`.
- [x] T021 Validate end-to-end compile/build after unification and status workflow updates.

## Execution Dependencies

- **Phase 1** must be completed first to establish `vite.config.js` and service stubs.
- **Phase 2 (US1)** and **Phase 5 (US4)** can be developed in parallel as they touch different domains (`applications` vs `profiles`).
- **Phase 3 (US2)** requires Phase 2 to be done or stubbed because it relies on clicking through an application ID.
- **Phase 4 (US3)** relies directly on the layout structured in Phase 3.
- **Phase 6** should be done last as a final polish step.
