# Feature Specification: Admin Dashboard and Jobs Management

**Feature Branch**: 005-admin-dashboard-jobs
**Created**: 2026-04-09
**Status**: Draft
**Input**: User description: "Phase 5 Admin Dashboard and Jobs Management"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Admin views platform metrics (Priority: P1)

As an administrator, I want to view a top-level dashboard with summary metrics (total users, active jobs, total applications, and uploaded CVs) so that I can monitor the overall health and activity of the platform at a glance.

**Why this priority**: The dashboard is the primary entry point for the administrative workflow and provides immediate situational awareness for operations.

**Independent Test**: Can be fully tested by logging in as an Admin and verifying that the numerical counters on the home dashboard accurately reflect the current records in the database.

**Acceptance Scenarios**:

1. **Given** the database contains 10 jobs and 50 applications, **When** the admin loads the dashboard, **Then** the summary cards display "10 Jobs" and "50 Applications".
2. **Given** the database is entirely empty (a new instance), **When** the admin loads the dashboard, **Then** the summary cards gracefully display "0" without errors.

---

### User Story 2 - Admin creates a new job posting (Priority: P1)

As an administrator, I want to create new job postings with comprehensive details (title, company, description, requirements, skills, location, type, salary range, and deadline) so that users can discover and apply for them.

**Why this priority**: Without the ability to post jobs, the platform has no content for candidates to consume, making it the most critical administrative capability.

**Independent Test**: Can be fully tested by filling out the "Create Job" form, submitting it, and verifying the new job immediately appears in the public-facing Jobs list.

**Acceptance Scenarios**:

1. **Given** the admin is on the "Create Job" page, **When** they fill out all required fields and submit, **Then** the job is saved and a success message is displayed.
2. **Given** the admin attempts to submit a job with a deadline in the past, **When** they click save, **Then** the system rejects the submission with a clear validation error.
3. **Given** the admin attempts to submit without a title or description, **When** they click save, **Then** the form prevents submission and highlights the missing fields.

---

### User Story 3 - Admin updates an existing job posting (Priority: P2)

As an administrator, I want to edit existing job postings to correct mistakes or update requirements over time.

**Why this priority**: Job details frequently change during the hiring lifecycle; admins must be able to adapt listings without having to delete and recreate them.

**Independent Test**: Can be fully tested by modifying an existing job's title and seeing the update immediately reflected on both the admin panel and the public job board.

**Acceptance Scenarios**:

1. **Given** an existing active job, **When** the admin updates the job's salary range and saves, **Then** the new salary range is persisted and displayed correctly on the public job details page.

---

### User Story 4 - Admin deletes a job posting (Priority: P2)

As an administrator, I want to delete a job posting so that it is completely removed from the system and no longer accepts applications.

**Why this priority**: Required for cleaning up test data or removing roles that were posted by mistake.

**Independent Test**: Can be tested by deleting a job and verifying it disappears from both the admin listing and the public application pipelines.

**Acceptance Scenarios**:

1. **Given** an existing job, **When** the admin clicks "Delete", **Then** the system prompts for a final confirmation to prevent accidental clicks.
2. **Given** the admin confirms the deletion, **When** the action completes, **Then** the job is removed from the list and users can no longer view its public page.
3. **Given** a job with existing applications, **When** the admin deletes it, **Then** the system executes a "soft-delete" (archive) by marking the job as inactive, preserving historical application and audit data while hiding the job from public applicant views.

---

### Edge Cases

- What happens when an admin enters extremely long text strings into the job description or skills fields? (UI truncation/clipping risk).
- How does the system handle concurrent edits if two admins try to update the same job posting simultaneously?
- How does the dashboard handle extremely large dataset counts (e.g., 100,000+ applications)? (Query performance risk).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST provide an authenticated Admin Dashboard displaying summary counts for Users, Jobs, Applications, and CVs.
- **FR-002**: The system MUST provide a secure interface for Admins to view an interactive list of all job postings.
- **FR-003**: The system MUST allow Admins to Create, Read, Update, and Delete (CRUD) job postings.
- **FR-004**: The system MUST validate job forms to ensure required fields (Title, Company, Description) are present before submission.
- **FR-005**: The system MUST validate chronological fields, preventing job deadlines from being set in the past during creation.
- **FR-006**: The system MUST require an explicit, secondary confirmation step from the admin before executing a "Delete Job" action.
- **FR-007**: The system MUST reflect created or updated jobs immediately in the public-facing user application scope.
- **FR-008**: The system MUST log job CRUD operations into the udit_logs tracking table.

### Key Entities 

- **Jobs**: The central entity configured by admins containing the listing details and deadline timelines.
- **Applications**: Read-only counts aggregated for metrics.
- **Profiles**: Read-only counts aggregated for user metrics.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Admins can successfully create and publish a new job posting in under 2 minutes.
- **SC-002**: 100% of invalid job submissions (missing titles, past deadlines) are caught by the client-side validation without requiring a server roundtrip.
- **SC-003**: The top-level dashboard metrics (counts) load in under 1 second, even with up to 10,000 application records in the database.
- **SC-004**: Accidental job deletions are reduced to 0% due to the mandatory confirmation flow.

## Assumptions

- We assume the existing Supabase Authentication architecture correctly provisions and identifies "Admin" user sessions to securely guard these private routes.
- We assume all metric aggregations on the dashboard will not exceed Supabase's standard API response size limits during the MVP phase, allowing simple COUNT queries.
- We assume standard web-based dialog modals or styled equivalents will suffice for the delete confirmation flow.
