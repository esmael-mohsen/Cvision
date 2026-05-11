# Implementation Tasks: Phase 10 Testing, Stabilization, and Demo Readiness

## Phase 1: Setup
**Goal**: Initialize the testing framework and project structures required for stabilization and demo readiness.
- [x] T001 Ensure the test reporting directory structure exists for specs/010-testing-stabilization.
- [x] T002 Generate the structured test ledger file according to the defined contract format in specs/010-testing-stabilization/test-report.md.

## Phase 2: Foundational
**Goal**: Establish the pre-seeded demo state in the Supabase local environment as explicitly demanded by the research documents and clarifications.
- [x] T003 Update supabase/seed.sql to generate 1 Admin user and 2 Applicant users inside auth.users.
- [x] T004 Update supabase/seed.sql to generate 3 published job postings inside public.jobs.
- [x] T005 Update supabase/seed.sql to insert 2 applied job applications inside public.job_applications with corresponding entries in storage.objects for PDF CV payloads.

## Phase 3: User Story 1 (End-to-End Applicant Experience Validation)
**Goal**: Validate the core consumer value stream is fully functional and defect-free.
- [x] T006 [US1] Record end-to-end applicant signup, viewing, and application submission verification steps into specs/010-testing-stabilization/test-report.md.
- [x] T007 [P] [US1] Add duplicate application prevention verification (the system blocks an applicant applying twice to the same job) test case to specs/010-testing-stabilization/test-report.md.

## Phase 4: User Story 2 (End-to-End Admin Management Validation)
**Goal**: Validate the platform administration, job curation, and application review workflows are fully functional.
- [x] T008 [US2] Record admin login, job CRUD creation, and applications list viewing test cases into specs/010-testing-stabilization/test-report.md.
- [x] T009 [P] [US2] Implement the manual verification steps for testing optimistic concurrency (Conflict Error on concurrent admin job edits) into specs/010-testing-stabilization/test-report.md.
- [x] T010 [US2] Add test instructions to verify the admin triggers the AI analysis (mock and real mode) and displays results without UI failure in specs/010-testing-stabilization/test-report.md.

## Phase 5: User Story 3 (Security, Role Separation, and Resilience Validation)
**Goal**: Verify the system degrades gracefully, prevents cross-role leaks, and enforces resource caps.
- [x] T011 [US3] Record verification cases ensuring applicant accounts get blocked and redirected when navigating to admin routes in specs/010-testing-stabilization/test-report.md.
- [x] T012 [P] [US3] Add verification steps proving the backend and UI gracefully reject bad inputs, including explicitly rejecting CV uploads exceeding the 5MB file limit, invalid file formats, and missing mandatory fields in specs/010-testing-stabilization/test-report.md.
- [x] T013 [P] [US3] Add test coverage validating that if the AI mock delay takes longer than the frontend timeout threshold, the UI presents a soft failure generic error status instead of crashing in specs/010-testing-stabilization/test-report.md.

## Phase 6: Defect Remediation
**Goal**: Address and patch all identified critical and major defects discovered during the execution of Phases 3-5 (SC-004).
- [x] T016 Triage and implement codebase patches for any failed scenarios logged in specs/010-testing-stabilization/test-report.md.
- [x] T017 Re-run previously failed test scenarios to verify patches and update their status to Pass in test-report.md.

## Phase 7: Polish
**Goal**: Produce the ultimate Demo Script summarizing the happy paths and tested constraints for stakeholder presentation.
- [x] T014 Create the finalized structured specs/010-testing-stabilization/demo-script.md containing Prerequisites (seed db), Act I (Applicant), Act II (Admin), and Act III (Edge cases).
- [ ] T015 Run the finalized demo script sequence manually to ensure successful runtime execution in under 10 minutes.

## Dependencies
- Phase 2 (Foundational pre-seeding) must be completed before performing testing of Phase 3, 4, and 5 flows.
- Tasks labeled [P] under User Stories represent distinct edge case checks that can be written/validated in parallel.

## Implementation Strategy
- **MVP First**: Establish the test report format and initialize Supabase seeding data.
- **Incremental Delivery**: Move User Story by User Story logging the manual operations required and running them sequentially.

