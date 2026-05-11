# Test Report: Phase 10 Testing, Stabilization, and Demo Readiness

## Metadata

- Date: 2026-04-12
- Environment: Local Supabase + Vite development mode
- Data State: Pre-seeded sample data
- Execution Owner: QA/Engineering

## Scenario Ledger

| Scenario ID | User Story | Test Case | Status | Notes | Related Issue |
|---|---|---|---|---|---|
| US1-01 | US1 | Signup, email verification, and login complete successfully. | Not Run | Pending execution during implementation. | N/A |
| US1-02 | US1 | Applicant can browse jobs, search, and open job details. | Not Run | Pending execution during implementation. | N/A |
| US1-03 | US1 | Applicant can upload a valid CV and submit a job application. | Not Run | Pending execution during implementation. | N/A |
| US1-04 | US1 | Applicant can view submitted application status. | Not Run | Pending execution during implementation. | N/A |
| US1-05 | US1 | Duplicate application attempt for same job is blocked with clear feedback. | Not Run | Pending execution during implementation. | N/A |
| US2-01 | US2 | Admin can login and perform job CRUD operations. | Not Run | Pending execution during implementation. | N/A |
| US2-02 | US2 | Admin can view users list and applications list. | Not Run | Pending execution during implementation. | N/A |
| US2-03 | US2 | Concurrent admin edits result in conflict error for secondary save. | Not Run | Pending execution during implementation. | N/A |
| US2-04 | US2 | Admin triggers AI analysis in mock mode and sees stable result UI. | Not Run | Pending execution during implementation. | N/A |
| US2-05 | US2 | Admin triggers AI analysis in real mode and sees stable result UI. | Not Run | Pending execution during implementation. | N/A |
| US3-01 | US3 | Applicant/unauthenticated users are blocked from admin routes. | Not Run | Pending execution during implementation. | N/A |
| US3-02 | US3 | CV uploads above 5MB are blocked by UI/API with clear message. | Not Run | Pending execution during implementation. | N/A |
| US3-03 | US3 | Invalid file formats are blocked with user-friendly message. | Not Run | Pending execution during implementation. | N/A |
| US3-04 | US3 | Missing mandatory inputs are blocked with user-friendly message. | Not Run | Pending execution during implementation. | N/A |
| US3-05 | US3 | AI timeout path shows soft-failure UI state without crashing. | Not Run | Pending execution during implementation. | N/A |

## Verification Procedures

### US1 Validation Steps

#### US1-01 Signup, Email Verification, and Login

1. Open the signup page and register a new test account.
2. Verify that the account receives or simulates email verification.
3. Sign in using the verified credentials.
4. Confirm the app redirects to authenticated user pages without console errors.

Expected outcome:
- Account creation and login complete successfully.
- No unhandled errors appear in browser or API logs.

#### US1-02 Job Browsing and Search

1. Open the jobs listing page as an authenticated applicant.
2. Perform a keyword search against seeded roles.
3. Open at least one job details page from results.

Expected outcome:
- Listings render correctly.
- Search returns relevant filtered jobs.
- Job details page loads complete role content.

#### US1-03 CV Upload and Application Submission

1. Select a job and submit an application with a valid PDF under 5MB.
2. Confirm file upload completes and submission request succeeds.
3. Confirm the record appears in the database with expected status.

Expected outcome:
- CV is accepted and linked to the submitted application.
- Application record is created exactly once.

#### US1-04 Applicant Application Status Visibility

1. Open the applicant profile/applications view.
2. Verify the newly submitted application is listed with current status.

Expected outcome:
- Applicant can see status and job linkage for submitted applications.

#### US1-05 Duplicate Application Prevention

1. Attempt to re-apply to the same job with the same user account.
2. Observe API response and UI feedback.

Expected outcome:
- Duplicate application is blocked.
- User receives explicit actionable feedback.

### US2 Validation Steps

#### US2-01 Admin Login and Job CRUD

1. Sign in as seeded admin user.
2. Create a new job posting.
3. Update one existing seeded job.
4. Delete or archive a job according to admin policy.

Expected outcome:
- Admin CRUD operations succeed without permission errors.

#### US2-02 Admin Users and Applications Views

1. Open admin users listing.
2. Open admin applications listing.
3. Verify seeded entities are visible and correctly structured.

Expected outcome:
- Users and applications list pages load and display data correctly.

#### US2-03 Optimistic Concurrency Conflict

1. Open the same job edit page in two separate sessions.
2. Save changes in session A.
3. Save different changes in session B without refreshing.

Expected outcome:
- Session B receives a conflict error.
- UI requests refresh/reload before retry.

#### US2-04 AI Analysis Trigger (Mock Mode)

1. Set `USE_MOCK_AI=true`.
2. Trigger AI analysis on a pending application.
3. Open admin application details and inspect rendered result state.

Expected outcome:
- Mock analysis completes.
- Result view remains stable and correctly populated.

#### US2-05 AI Analysis Trigger (Real Mode)

1. Set `USE_MOCK_AI=false` with valid API URL/token.
2. Trigger analysis for a pending application.
3. Validate UI rendering and adapter state transitions.

Expected outcome:
- Real adapter path executes without unhandled exceptions.
- Admin view displays either completed or controlled fallback state.

### US3 Validation Steps

#### US3-01 Role Separation and Unauthorized Route Blocking

1. Access admin routes while unauthenticated.
2. Access admin routes while signed in as applicant.

Expected outcome:
- Unauthorized users are redirected or blocked.
- No cross-role data exposure occurs.

#### US3-02 CV > 5MB Rejection

1. Attempt CV upload with a file larger than 5MB.
2. Observe client-side and server-side handling.

Expected outcome:
- Upload is rejected with clear "file too large" messaging.

#### US3-03 Invalid CV Format Rejection

1. Attempt CV upload with unsupported extension (e.g., `.exe`).
2. Observe validation behavior.

Expected outcome:
- Upload is rejected with clear file-type guidance.

#### US3-04 Missing Mandatory Field Validation

1. Submit application with one or more required fields missing.
2. Confirm validation in UI and API boundary.

Expected outcome:
- Submission is blocked gracefully.
- Missing field feedback is explicit and user-friendly.

#### US3-05 AI Timeout Soft-Failure Handling

1. Force slow response (`MOCK_AI_DELAY_MS` above frontend threshold or remote timeout).
2. Trigger analysis and monitor UI state transitions.

Expected outcome:
- UI displays soft failure/retry state.
- No crash, white screen, or unhandled error occurs.

## Defect Triage Log

| Defect ID | Severity | Source Scenario | Summary | Resolution | Verification Status |
|---|---|---|---|---|---|
| None | N/A | N/A | No failed scenarios have been logged yet. | N/A | N/A |

## Execution Notes

| Check ID | Scope | Result | Notes |
|---|---|---|---|
| ENV-001 | `supabase db reset --yes` | Blocked | Docker CLI/desktop unavailable in current environment. |
| ENV-002 | `supabase db reset --yes` | Blocked | Docker engine pipe `//./pipe/docker_engine` unavailable on Windows; Supabase CLI requires Docker Desktop for local reset. |
| SMK-001 | `cd src; npm run build` | Pass | Production build completed successfully. |
| SMK-002 | `cd src; npm run dev` | Pass | Vite server started successfully on `http://localhost:5175/`. |

## Remediation Verification

- Re-run scope: No failed scenarios available yet.
- Result: N/A until scenario execution produces failures.
