# Feature Specification: Foundation and Architecture

**Feature Branch**: `001-foundation-architecture`  
**Created**: 2026-04-08  
**Status**: Draft  
**Input**: User description: "Read Phase 1 from docs\implementationPlan.md - and according to the best practices of Github's speckit, create the first spec"

## Clarifications

### Session 2026-04-08
- Q: How should roles be enforced in the database? → A: A `role` enum or text column in the `profiles` table
- Q: How is the mock AI processing triggered? → A: Database Trigger (Supabase webhook / Edge Function automatically fires an AI serverless request when a new application is inserted)
- Q: What constraints should be placed on CV uploads? → A: Enforce a strict file size limit (e.g., 5MB or 10MB) and allow only `.pdf` and `.docx` extensions via Supabase Storage policies.
- Q: What happens when the AI processing fails? → A: Mark application status as `failed` in the database, retain the CV file, and allow Admins to manually retry analysis.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Core Data Persistence Preparation (Priority: P1)

As a system, I need a predefined database schema mapping all core entities (profiles, jobs, applications, analysis_results, audit_logs) so that subsequent application features have a stable data foundation.

**Why this priority**: Without a database schema, no user or admin workflows can persist data, making it the absolute prerequisite for the MVP.

**Independent Test**: Can be fully tested by verifying that schema setup scripts or diagrams correctly represent the required entities, attributes, and relationships without errors.

**Acceptance Scenarios**:

1. **Given** the need to store data, **When** the schema is reviewed, **Then** it must include definitions for users, admins, jobs, CV applications, and AI results.
2. **Given** role-based requirements, **When** evaluating the schema, **Then** it must support distinguishing between User and Admin roles.

---

### User Story 2 - Access Control and Route Mapping (Priority: P1)

As a developer and security auditor, I need a clear inventory of all application pages and a map defining which routes are public, user-only, or admin-only, so that role segregation is guaranteed.

**Why this priority**: Security by default requires knowing exactly which routes need protection before building them to prevent accidental data exposure.

**Independent Test**: Can be tested by reviewing the routing and access control document to ensure every required MVP page has an assigned access level.

**Acceptance Scenarios**:

1. **Given** the MVP scope, **When** reviewing the page inventory, **Then** all required user and admin pages must be listed.
2. **Given** the two actor types, **When** checking the route map, **Then** clear boundaries must exist between public, user, and admin spaces.

---

### User Story 3 - AI Integration Contract (Priority: P2)

As a backend service, I need a defined AI request/response contract so that the mock AI adapter can be built and later swapped for the real AI API.

**Why this priority**: The mock AI strategy relies entirely on a stable contract. Defining it early unblocks the application flow development.

**Independent Test**: Can be tested by validating that the contract includes all required request parameters (job details, CV text) and expected response fields (scores, strengths).

**Acceptance Scenarios**:

1. **Given** the need to analyze CVs, **When** an AI request is formulated, **Then** it must match the predefined request payload structure.
2. **Given** an AI analysis completion, **When** the mock responds, **Then** it must return the standardized response contract.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST define the core data schema to persist profiles, jobs, applications, and AI results.
- **FR-002**: System MUST establish a route map distinguishing public, user, and admin views.
- **FR-003**: System MUST document the exact AI request and response JSON payloads to serve as the integration contract.
- **FR-004**: System MUST define the storage bucket strategy for CV uploads, including generic access restrictions, enforcing a strict file size limit (e.g., 5MB or 10MB) and allowing only `.pdf` and `.docx` extensions via Supabase Storage policies.
- **FR-005**: System MUST centralize environment configuration placeholders (e.g., Supabase URL, AI Mode flag).
- **FR-006**: System MUST document the mock-to-real AI replacement strategy to ensure smooth future transition.
- **FR-007**: System MUST handle AI processing failures by marking the application status as `failed` in the database, retaining the uploaded CV file, and exposing a "Retry Analysis" option for Admins.

### Key Entities

- **Profiles**: Stores user context and role (User/Admin). Role is strictly enforced via a `role` enum or text column in this table, mapped to Supabase RLS.
- **Jobs**: Stores job posts created by Admin.
- **Applications**: Links users to jobs and their uploaded CVs, tracks AI processing state. Triggers AI analysis via Supabase webhook/Edge Function on insert.
- **Analysis Results**: Stores the mocked (or real) AI evaluation of an application.
- **Audit Logs**: Records system actions for security and traceability.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of the Phase 1 deliverables (Architecture draft, Route structure, Schema draft, Config strategy, AI contract) are documented and approved.
- **SC-002**: The defined schema covers all data needs outlined in the MVP scope without requiring major structural changes in subsequent phases.
- **SC-003**: The AI contract specifies a technology-agnostic JSON structure suitable for both the immediate mock and the eventual FastAPI backend.
- **SC-004**: Route map explicitly assigns an access level (Public, User, Admin) to every planned page.

## Assumptions

- The Supabase platform will be used for Auth, DB, and Storage.
- The project will use a dedicated mock API or an internal service abstraction layer that returns hardcoded/simulated responses matching the AI contract.
- The AI contract defined here will be strictly followed by the eventual real AI service to prevent rewriting the core application.
