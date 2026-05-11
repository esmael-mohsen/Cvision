# Implementation Tasks: Mock AI Integration and Result Persistence

## Phase 1: Setup

- [X] T001 Initialize the Supabase Edge Function process_application in supabase/functions/process_application/index.ts
- [X] T002 Generate database migration script for adding JSONB and status columns in supabase/migrations/

## Phase 2: Foundational

- [X] T003 Implement database migration in supabase/migrations/ to add ai_status and ai_analysis columns to job_applications
- [X] T004 Create database webhook trigger in the migration script to call process_application Edge Function on INSERT to job_applications

## Phase 3: Automate CV Review Processing [US1]

Story Goal: Admins need the system to automatically process uploaded CVs through a mock AI service to generate a candidate fit score and analysis summary.
Independent Test: Can be fully tested by submitting a test application and verifying that an AI analysis result is generated and saved within a simulated timeframe.

- [X] T005 [P] [US1] Implement Deno logic in supabase/functions/process_application/index.ts to validate incoming webhook payload
- [X] T006 [P] [US1] Implement Deno logic in supabase/functions/process_application/index.ts to update ai_status to processing before delay
- [X] T007 [P] [US1] Implement simulated delay and mock payload generation in supabase/functions/process_application/index.ts
- [X] T008 [US1] Implement result persistence logic in supabase/functions/process_application/index.ts to update ai_status to completed and write JSONB payload to ai_analysis
- [X] T009 [US1] Implement failure and timeout handling using AbortSignal.timeout in supabase/functions/process_application/index.ts to set ai_status to failed

## Phase 4: Admin Views AI Analysis Results [US2]

Story Goal: Admins need to view the persisted AI analysis results on the application details view to make informed hiring decisions quickly.
Independent Test: Can be tested independently by attaching mock AI results to an application and verifying they render correctly on admin details.

- [X] T011 [P] [US2] Update src/admin-application-details.html to add DOM containers for AI fit score, summary, strengths, and weaknesses
- [X] T012 [P] [US2] Update src/admin-application-details.html to add DOM containers for processing and failed AI states
- [X] T013 [US2] Update src/src/services/admin-service.js and src/src/admin/application-details.js to fetch and normalize ai_analysis and ai_status
- [X] T014 [US2] Update src/src/admin/application-details.js to render completed AI analysis data into the created structure
- [X] T015 [US2] Update src/src/admin/application-details.js to display loading or error UI based on ai_status values

## Phase 5: Polish & Final Verification

- [X] T016 Verify migration and webhook setup via Supabase CLI migration push
- [X] T017 Review and refine Edge Function log output for debugging visibility in process_application

## Dependencies

- Setup (Phase 1)
- Foundational (Phase 2, depends on Phase 1)
- Automate CV Review Processing [US1] (Phase 3, depends on Phase 2)
- Admin Views AI Analysis Results [US2] (Phase 4, depends on Phase 3 and Phase 2)
- Polish (Phase 5, depends on Phase 4)

## Parallel Execution Examples

- process_application tasks T005-T007 and frontend setup tasks T011-T012 can run in parallel once foundational migration is complete

