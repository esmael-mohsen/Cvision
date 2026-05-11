# Tasks: User Job Browsing Experience

**Input**: Design documents from /specs/003-job-browsing/
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/jobs-api.md

## Format: [ID] [P?] [Story] Description

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)

## Phase 1: Setup & Initialization
- [X] T001 Initialize src/jobs.html skeleton layout
- [X] T002 [P] Initialize src/job-details.html skeleton layout
- [X] T003 [P] Initialize src/onboarding.html skeleton layout
- [X] T004 Initialize src/src/ui/pages/jobs.js
- [X] T005 [P] Initialize src/src/ui/pages/job-details.js
- [X] T006 [P] Initialize src/src/ui/pages/onboarding.js
- [X] T007 Initialize src/src/ui/components/job-card.js
- [X] T008 [P] Initialize src/src/ui/components/search-filter.js
- [X] T009 [P] Initialize src/src/ui/components/empty-state.js
- [X] T010 Initialize src/src/services/jobs-service.js adapter

## Phase 2: Foundational 
- [X] T011 Create and execute Supabase SQL migration for jobs table according to data-model.md
- [X] T012 Create and execute Supabase SQL migration for job_applications table according to data-model.md
- [X] T013 Populate mock job data into Supabase jobs table for testing

## Phase 3: User Story 1 - Job Discovery & Feed (P1)
**Goal**: Provide a feed of available job listings using infinite scroll so users can discover new opportunities.
**Independent Test**: Load jobs page and verify scrollable list of mock jobs appears and empty state shows when no jobs exist.

- [X] T014 [US1] Implement getJobs API method in src/src/services/jobs-service.js supporting limit/offset
- [X] T015 [US1] [P] Implement renderJobCard logic in src/src/ui/components/job-card.js
- [X] T016 [US1] [P] Implement renderEmptyState logic in src/src/ui/components/empty-state.js
- [X] T017 [US1] Build the main DOM layout in src/jobs.html (Header, Main Feed container, Loading Spinner)
- [X] T018 [US1] Implement Infinite Scroll Intersection Observer and data fetching logic in src/src/ui/pages/jobs.js

## Phase 4: User Story 2 - Job Search and Filtering (P2)
**Goal**: Allow users to search by keyword and filter by Location, Job Type, and Remote Status.
**Independent Test**: Use filter sidebar/header to search "Developer" and tick "Remote", verifying job feed updates correctly.

- [X] T019 [US2] Update getJobs API method in src/src/services/jobs-service.js to accept search query, remote, job_type, and location filters
- [X] T020 [US2] [P] Implement setupSearchFilter logic and rendering in src/src/ui/components/search-filter.js
- [X] T021 [US2] Intergrate search/filter HTML elements into src/jobs.html
- [X] T022 [US2] Bind filter state changes to trigger getJobs and reset feed in src/src/ui/pages/jobs.js

## Phase 5: User Story 3 - Job Details & Application Entry (P2)
**Goal**: Route users to full job description page and allow application.
**Independent Test**: Click job card to navigate view full details. Click apply to submit application.

- [X] T023 [US3] Implement getJobDetails(id) API method in src/src/services/jobs-service.js
- [X] T024 [US3] [P] Implement applyForJob(jobId, userId) API method in src/src/services/jobs-service.js
- [X] T025 [US3] Build detailed view DOM layout in src/job-details.html
- [X] T026 [US3] Connect job cards in src/src/ui/pages/jobs.js to navigate to /job-details.html?id=XYZ
- [X] T027 [US3] Parse URL id parameter, fetch data, and render job details in src/src/ui/pages/job-details.js
- [X] T028 [US3] Implement "Apply" button logic requiring authentication and triggering applyForJob in src/src/ui/pages/job-details.js

## Phase 6: User Story 4 - User Onboarding (P3)
**Goal**: Guide new users through initial preferences and feature introductions.
**Independent Test**: Load onboarding and complete steps to redirect to jobs feed.

- [X] T029 [US4] Build multi-step onboarding UI in src/onboarding.html
- [X] T030 [US4] Implement interactive slide logic and completion tracking in src/src/ui/pages/onboarding.js
- [X] T031 [US4] Update authentication routing (from Phase 2) to redirect new signups to /onboarding.html instead of verification/jobs directly where appropriate

## Final Phase: Polish & Cross-Cutting
- [X] T032 Add graceful degradation error states to getJobs and getJobDetails calls inside UI components
- [X] T033 Verify UI matches Tailwind Glassmorphism design language on all new files
- [X] T034 Adjust routing guards to permit public access to jobs.html and job-details.html while protecting apply actions.

## Dependencies

- **US1** depends on complete Phase 2 backend tables.
- **US2** depends on US1.
- **US3** depends on US1.
- **US4** is largely independent but expects authentication flows from prior architecture features to be modified.

## Implementation Strategy

We will deliver this feature incrementally. **MVP delivery consists solely of US1 and US3 (Viewing feed and applying)**. Only once core viewing and applying are locked in should US2 (Filters) and US4 (Onboarding) be attacked to ensure value delivery.



