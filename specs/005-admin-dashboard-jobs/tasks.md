# Tasks: 005-admin-dashboard-jobs

**Input**: Design documents from `/specs/005-admin-dashboard-jobs/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/admin-ui.md

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story. Tests are manual E2E as defined in the plan.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Admin UI templates and project file initialization

- [x] T001 Create boilerplate `src/admin-dashboard.html` for Admin Entry
- [x] T002 Create boilerplate `src/admin-jobs.html` for jobs management table
- [x] T003 Create boilerplate `src/src/admin/dashboard.js`
- [x] T004 Create boilerplate `src/src/admin/jobs.js`
- [x] T005 Create database migration adding `is_active BOOLEAN NOT NULL DEFAULT true` to `jobs` table

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Route Isolation, RLS Policy configuration, and Database schema completion that MUST be complete before ANY user story can be implemented.

- [x] T006 Update Supabase RLS policies for `jobs` table (allow Public `SELECT` only where `is_active = true`, allow Admin full CRUD)
- [x] T007 Implement Route Isolation check in `src/src/admin/dashboard.js` (Verify Admin role/claim, redirect missing auth to `/jobs.html`)
- [x] T008 Implement Route Isolation check in `src/src/admin/jobs.js` (Verify Admin role/claim, redirect missing auth to `/jobs.html`)
- [x] T009 Build shared Admin Navigation menu component internally in `src/admin-dashboard.html` and `src/admin-jobs.html`

---

## Phase 3: User Story 1 - Admin views platform metrics (Priority: P1) 🎯 MVP

**Goal**: As an administrator, I want to view a top-level dashboard with summary metrics (Users, Jobs, Applications, CVs) so that I can monitor the overall health and activity of the platform at a glance.

**Independent Test**: Can be fully tested by logging in as an Admin and verifying that the numerical counters on the home dashboard accurately reflect the current records in the database.

### Implementation for User Story 1

- [x] T010 [US1] Build metrics cards UI layout (Users, Active Jobs, Applications, Uploaded CVs) in `src/admin-dashboard.html`
- [x] T011 [US1] Implement metrics aggregation logic fetching active jobs count, applications count, user count, and uploaded CV count in `src/src/admin/dashboard.js`
- [x] T012 [US1] Bind all fetched metrics to the UI cards to display data dynamically in `src/admin-dashboard.html`

---

## Phase 4: User Story 2 - Admin creates a new job posting (Priority: P1)

**Goal**: As an administrator, I want to create new job postings with comprehensive details (title, company, description, requirements, skills, location, type, salary range, and deadline) so that users can discover and apply for them.

**Independent Test**: Can be fully tested by filling out the "Create Job" form, submitting it, and verifying the new job immediately appears in the public-facing Jobs list.

### Implementation for User Story 2

- [x] T013 [US2] Build Job Management table container and Create Job modal/form in `src/admin-jobs.html`
- [x] T014 [P] [US2] Fetch and render existing jobs (including inactive) descending by `created_at` in the admin table in `src/admin-jobs.html`
- [x] T015 [US2] Implement form validation logic (required fields: Title, Company, Description; chronological deadline) in `src/src/admin/jobs.js`
- [x] T016 [US2] Implement Supabase `INSERT` logic for new job creation with a success feedback message in `src/src/admin/jobs.js`

---

## Phase 5: User Story 3 - Admin updates an existing job posting (Priority: P2)

**Goal**: As an administrator, I want to edit existing job postings to correct mistakes or update requirements over time.

**Independent Test**: Can be fully tested by modifying an existing job's title and seeing the update immediately reflected on both the admin panel and the public job board.

### Implementation for User Story 3

- [x] T017 [US3] Add Edit action button and logic to populate modal/form with existing job data in `src/admin-jobs.html`
- [x] T018 [US3] Implement Supabase `UPDATE` logic for modifying an existing job and storing it in `src/src/admin/jobs.js`
- [x] T019 [US3] Re-render the specific job table row accurately upon successful update in `src/admin-jobs.html`

---

## Phase 6: User Story 4 - Admin deletes a job posting (Priority: P2)

**Goal**: As an administrator, I want to delete a job posting so that it is completely removed from the system and no longer accepts applications using a "soft-delete".

**Independent Test**: Can be tested by deleting a job and verifying it disappears from both the public application pipelines but remains visible in the Admin table marking the archive.

### Implementation for User Story 4

- [x] T020 [US4] Add Delete action button to the table row and wire up a secondary confirmation prompt in `src/admin-jobs.html`
- [x] T021 [US4] Implement Supabase `UPDATE` logic setting `is_active = false` instead of SQL `DELETE` in `src/src/admin/jobs.js`
- [x] T022 [US4] Update the job table row to reflect "Inactive" status and optionally block re-editing upon successful soft-delete in `src/admin-jobs.html`

---

## Phase 7: Polish & Cross-Cutting Concerns

**Goal**: Apply final touch-ups, public constraint synchronization, and audit logging to round off the Admin UI iteration.

- [x] T023 Update `src/src/ui/pages/jobs.js` public job fetching logic to ensure `is_active = true` is respected explicitly within the JS code.
- [x] T024 Update `src/src/ui/pages/job-details.js` public fetching logic to ensure users attempting direct traversal are rejected if `is_active = false`.
- [x] T025 Connect Audit Logging (`INSERT` to `audit_logs`) for Admin Job CRUD Operations in `src/src/admin/jobs.js`.
- [x] T026 Conduct final visual QA verification across all metrics reflecting soft-deletions on the Admin Dashboard natively.
