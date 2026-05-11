# CVision Implementation Plan

## 1. Implementation Overview

### 1.1 Primary Goal
Deliver the complete frontend and backend MVP of CVision for a single-company hiring workflow, while integrating a mock AI analysis service that simulates the future FastAPI AI API.

### 1.2 Current Delivery Strategy
Because the real AI model and FastAPI service will take more time to complete, the current implementation will proceed with a mocked AI integration. The application must be fully usable and testable before the real AI service is available.

The system must therefore be built around an abstraction layer that allows:
- current use of a mock AI endpoint or simulator
- future replacement with the real AI FastAPI endpoint
- minimal impact on UI, database, and business flow when the real AI is connected

### 1.3 Implementation Ownership
This implementation plan focuses primarily on the work owned by the frontend/backend developer:
- frontend pages and flows
- Supabase authentication
- database schema and relationships
- storage integration
- route protection and role separation
- audit logging
- AI integration contract and mock adapter
- end-to-end application flow readiness

The actual AI training pipeline, model development, and real FastAPI inference service are external dependencies that will be integrated later.

---

## 2. Product Implementation Objective

The implementation must produce a working MVP where:
- admins can authenticate and manage jobs
- users can authenticate, verify email, browse jobs, and apply using a CV
- CV files are uploaded and stored correctly
- applications are persisted with processing state
- mocked AI results are generated and stored
- admins can review application analysis results
- security rules are applied through authentication, access control, and audit logging
- the real AI API can later replace the mock integration with localized changes only

---

## 3. MVP Implementation Boundaries

### 3.1 In Scope
- onboarding screens
- user signup
- user login
- email verification
- admin login
- jobs listing
- job search and filtering
- job details page
- CV upload/apply flow
- admin dashboard
- jobs CRUD
- users listing
- applications listing
- application analysis view
- Supabase auth/database/storage integration
- mock AI integration
- audit logging
- role-based access control
- integration-readiness architecture

### 3.2 Out of Scope
- multi-company support
- advanced profile management
- candidate-facing AI analysis results
- report export
- notifications
- interview scheduling
- analytics beyond dashboard summaries
- chat or messaging
- payment systems
- production-grade AI orchestration
- full AI training implementation inside this scope

---

## 4. Key Architectural Principles

### 4.1 Separation of Concerns
The implementation must preserve clear separation between:
- presentation layer
- application/business flow logic
- data access logic
- Supabase integration
- storage logic
- AI integration logic

### 4.2 AI Isolation
AI must be treated as an external service, not as a core internal module. All requests to AI must pass through a dedicated integration layer.

No page, UI component, or generic database utility should directly contain mock AI logic.

### 4.3 Replaceability
The mock AI implementation must mimic the shape of the future real AI response as closely as possible. Switching later to the real FastAPI AI service should require changes only in:
- endpoint configuration
- request mapping
- response parsing
- environment/service implementation binding

### 4.4 Security by Default
Authentication, email verification, access control, and audit logging must be included in the implementation early, not postponed to the very end.

### 4.5 Phase-Based Delivery
The implementation must deliver the product in small, usable increments. Each phase should either:
- unlock a visible workflow
- complete a core system dependency
- reduce future integration risk

---

## 5. Assumptions and Dependencies

### 5.1 Assumptions
- the system serves one company only
- there are only two roles: user and admin
- job application requires CV upload
- one CV can be uploaded per application
- users can apply to multiple jobs
- AI results are visible only to admins
- English is the working language for CVs and job descriptions
- Supabase will handle authentication, database, and file storage
- the AI service will eventually be provided as a FastAPI endpoint

### 5.2 External Dependencies
- Supabase project setup and credentials
- storage bucket configuration
- email verification setup in Supabase Auth
- agreed AI request/response contract with AI teammate
- temporary mock AI response structure if final contract is not yet stable

### 5.3 Integration Dependency Risk
The AI service may not be ready during most of the frontend/backend implementation period. Therefore:
- no critical frontend/backend flow may depend on the real AI API being available
- mock AI behavior must be sufficient for testing all admin-side analysis views
- data schema must support future AI fields without redesign

---

## 6. Proposed Technical Structure

### 6.1 Frontend Stack
- HTML
- Tailwind CSS
- JavaScript

### 6.2 Backend Platform
- Supabase Auth
- Supabase Database
- Supabase Storage

### 6.3 AI Integration Layer
A dedicated AI integration layer must be created to:
- prepare request payloads
- send AI requests
- receive responses
- normalize response shape
- handle fallback and error cases
- provide one stable interface to the rest of the application

### 6.4 Configuration Strategy
Environment-specific values must be centralized, especially:
- Supabase URL
- Supabase key
- AI service base URL
- mode flag for mock vs real AI
- storage bucket identifiers
- route constants if needed

---

## 7. Domain Modules to Implement

### 7.1 Authentication Module
Responsible for:
- signup
- login
- session state
- logout
- email verification status handling
- route access checks
- role-based access filtering

### 7.2 User Module
Responsible for:
- onboarding experience
- browsing jobs
- searching/filtering jobs
- viewing job details
- CV submission
- application state visibility if needed

### 7.3 Admin Module
Responsible for:
- dashboard overview
- jobs management
- user listing
- application listing
- application detail view
- AI result display
- candidate comparison support per job

### 7.4 CV Application Module
Responsible for:
- upload validation
- storage upload
- application record creation
- extracted text persistence placeholder
- AI processing trigger
- AI status updates

### 7.5 AI Integration Module
Responsible for:
- mock AI simulation
- request/response contract enforcement
- persistence of returned analysis data
- processing status transitions
- future service swap readiness

### 7.6 Audit Logging Module
Responsible for:
- recording major actions
- preserving actor context
- preserving target context
- supporting security and traceability needs

---

## 8. Database and Storage Design Impact

### 8.1 Core Tables
The implementation is expected to cover these core persistence areas:

#### profiles
Purpose:
- store user profile and role information

Suggested fields:
- id
- full_name
- email
- role
- created_at

#### jobs
Purpose:
- store job posts created by admin

Suggested fields:
- id
- title
- company
- description
- requirements
- skills
- location
- job_type
- salary_range
- deadline
- created_by
- created_at
- updated_at

#### applications
Purpose:
- store job applications and uploaded CV references

Suggested fields:
- id
- user_id
- job_id
- cv_file_url
- extracted_text
- ai_status
- submitted_at

Suggested ai_status values:
- pending
- processing
- completed
- failed

#### analysis_results
Purpose:
- store AI response data related to an application

Suggested fields:
- id
- application_id
- match_score
- predicted_level
- strengths
- weaknesses
- ranking_score
- processed_at
- raw_response_json if needed

#### audit_logs
Purpose:
- record important actions for traceability and security

Suggested fields:
- id
- actor_id
- action
- target_type
- target_id
- details
- created_at

### 8.2 Storage Design
A dedicated storage bucket must be used for CV files.

Storage concerns:
- path naming convention
- ownership mapping
- access restrictions
- file type validation
- file size validation if required
- retrieval rules for admin and owner visibility

### 8.3 Access Control Design
Access rules must ensure:
- users can only access their own applications
- users cannot access admin pages
- admins can access all applications and analysis results
- CV files are not publicly exposed without control
- admin job management is protected

---

## 9. AI Mock Integration Contract

### 9.1 Objective
Allow the application to simulate the full AI workflow before the real AI API is ready.

### 9.2 Required Mock Behavior
The mock AI layer must be able to simulate:
- successful analysis result
- delayed processing if needed
- failed processing case
- response parsing and persistence
- realistic admin-facing output

### 9.3 Expected Mock Request Shape
The request sent to the AI layer should be designed around expected real usage.

Suggested request structure:
- application_id
- job_id
- user_id if needed
- job_title
- job_description
- job_requirements
- job_skills
- extracted_text
- cv_file_reference if needed

### 9.4 Expected Mock Response Shape
The mock response should simulate the final AI service contract.

Suggested response fields:
- application_id
- extracted_text
- match_score
- predicted_level
- strengths
- weaknesses
- ranking_score
- processed_at
- status

### 9.5 Normalization Rule
Even if the internal mock logic changes, the rest of the application must consume a normalized and stable AI result structure.

### 9.6 Swap Readiness Rule
When the real AI API is ready, replacement must be limited to:
- service implementation
- endpoint URL
- request mapper adjustments if needed
- response parser adjustments if needed

No application page should require architectural rewrites because of this swap.

---

## 10. Detailed Phase Plan

---

## Phase 1: Foundation, Architecture, and Schema

### 10.1 Objectives
- define overall application structure
- define page inventory
- define route map
- define user/admin flow boundaries
- define database schema
- define storage strategy
- define AI integration contract
- define environment/config strategy

### 10.2 Work Items
- document all required pages
- map public routes vs protected routes
- map user routes vs admin routes
- define required entities and relationships
- define job/application/result lifecycle
- define storage bucket purpose and file access assumptions
- define AI service abstraction boundary
- define mock-to-real replacement strategy

### 10.3 Deliverables
- architecture draft
- route structure
- schema draft
- initial constants/config organization
- AI request/response contract draft
- implementation sequencing baseline

### 10.4 Acceptance Criteria
- all major modules are identified
- all required data entities are defined
- route protection strategy is clear
- AI integration is explicitly isolated
- schema supports current mock AI and future real AI

### 10.5 Risks
- ambiguous AI contract
- schema changes later if admin result needs expand
- route confusion between admin and user spaces

---

## Phase 2: Authentication and Access Control

### 11.1 Objectives
- implement user signup/login
- implement admin login
- enable email verification
- enforce role separation
- protect pages based on role and auth state

### 11.2 Work Items
- configure Supabase Auth
- build signup page
- build login page
- build admin login page
- create auth state handling utilities
- implement logout
- implement verification checks
- implement route guards
- enforce admin-only routes
- enforce user-only experience where applicable

### 11.3 Deliverables
- working signup flow
- working login flow
- email verification support
- route protection logic
- role-aware navigation behavior

### 11.4 Acceptance Criteria
- user can sign up and log in
- email verification flow is enabled
- admin-only routes are blocked for users
- unauthenticated users cannot access protected areas
- session persistence works correctly

### 11.5 Edge Cases
- unverified user login
- expired session
- invalid credentials
- user trying to open admin routes manually
- admin attempting to access user flow unexpectedly

---

## Phase 3: User Job Browsing Experience

### 12.1 Objectives
- provide the complete user-side job browsing flow
- enable users to discover and open jobs easily
- prepare the final application entry point

### 12.2 Work Items
- build onboarding screens
- build jobs home page
- display job cards/listings
- build search/filter UI
- build job details page
- display key job fields consistently
- handle empty state when no jobs exist

### 12.3 Deliverables
- onboarding page(s)
- jobs listing page
- filter/search feature
- job details page
- navigation flow into apply step

### 12.4 Acceptance Criteria
- users can browse job listings
- users can filter or search jobs
- users can open full job details
- the apply action is discoverable and reachable
- empty and loading states are handled

### 12.5 Edge Cases
- no jobs available
- expired deadline jobs
- incomplete job data
- search with no results

---

## Phase 4: CV Upload and Application Submission

### 13.1 Objectives
- allow the user to upload a CV and submit an application for a selected job
- persist submission data
- create processing-ready records for AI integration

### 13.2 Work Items
- build upload/apply form
- validate file before upload
- upload CV to Supabase Storage
- create application record in database
- attach uploaded file reference
- prepare placeholder extracted_text field
- initialize ai_status
- display submission feedback to the user

### 13.3 Deliverables
- working CV upload flow
- linked application persistence
- file reference storage
- application status initialization

### 13.4 Acceptance Criteria
- user can upload a valid CV
- uploaded file is stored successfully
- application record is created correctly
- application links correct user to correct job
- ai_status starts in valid initial state

### 13.5 Edge Cases
- invalid file type
- missing file
- failed upload
- duplicate submission rules if enforced
- interrupted submission flow

---

## Phase 5: Admin Dashboard and Jobs Management

### 14.1 Objectives
- allow admins to manage jobs and monitor system activity
- build the core admin operational interface

### 14.2 Work Items
- build dashboard page
- display summary counts
- build jobs management listing
- build create job form
- build edit job flow
- build delete job flow
- add validation for job fields
- show success/failure messages
- reflect updated jobs in user listing flow

### 14.3 Deliverables
- admin dashboard
- jobs CRUD screens
- summary cards for users/jobs/applications/CVs

### 14.4 Acceptance Criteria
- admin can create jobs
- admin can edit jobs
- admin can delete jobs
- jobs appear correctly in user-side listing
- dashboard metrics render correctly

### 14.5 Edge Cases
- invalid deadline
- missing required fields
- delete confirmation flow
- empty dashboard states

---

## Phase 6: Users List and Applications Review

### 15.1 Objectives
- allow admins to inspect platform users and all submitted applications
- prepare the admin view that will later consume AI analysis output

### 15.2 Work Items
- build users list page
- build applications list page
- join jobs/applications/users for admin visibility
- show uploaded CV reference
- create application detail view
- prepare layout sections for analysis output
- support filtering applications by job if useful

### 15.3 Deliverables
- users list page
- applications page
- application detail screen
- CV visibility in admin view
- analysis display placeholders

### 15.4 Acceptance Criteria
- admin can see users
- admin can see submitted applications
- admin can distinguish which application belongs to which job and user
- application detail view is ready for analysis integration

### 15.5 Edge Cases
- user with no applications
- job with no applicants
- missing analysis result
- invalid CV reference

---

## Phase 7: Mock AI Integration and Result Persistence

### 16.1 Objectives
- connect the application flow to a mock AI service
- simulate the full analysis cycle
- persist returned analysis data for admin review

### 16.2 Work Items
- build AI service interface
- implement mock AI provider/service
- map application/job data into AI request payload
- simulate analysis response
- update application ai_status lifecycle
- persist analysis_results data
- connect admin application detail page to analysis result data
- handle success and failure response cases

### 16.3 Deliverables
- AI adapter/service module
- mock AI provider implementation
- request mapper
- response parser
- analysis_results persistence
- admin analysis display integration

### 16.4 Acceptance Criteria
- application can trigger mock AI analysis
- mock response is stored correctly
- admin can view match score
- admin can view predicted level
- admin can view strengths and weaknesses
- application status reflects final processing state

### 16.5 Edge Cases
- AI mock timeout simulation
- AI mock invalid payload
- AI mock failure response
- duplicate result persistence attempt
- partial analysis data

---

## Phase 8: Audit Logging and Security Hardening

### 17.1 Objectives
- improve traceability and enforce security-sensitive workflow behavior
- log major actions that matter to the project’s cyber security scope

### 17.2 Work Items
- create audit logging utility/service
- record signup actions
- record login actions
- record job creation/edit/delete actions
- record application submissions
- record admin viewing analysis results if included
- verify route restrictions
- verify protected data access
- verify verification-sensitive flow behavior

### 17.3 Deliverables
- audit_logs integration
- action logging on major workflows
- tightened route/data protections
- reviewed access patterns

### 17.4 Acceptance Criteria
- important actions are recorded in audit_logs
- unauthorized page access is blocked
- role-based visibility is enforced
- admin and user capabilities remain separated

### 17.5 Edge Cases
- unauthorized API/data access attempt
- stale session behavior
- user attempting to inspect another user’s application
- broken route deep-linking into protected screens

---

## Phase 9: AI Integration Readiness Refactor

### 18.1 Objectives
- ensure the codebase is prepared for low-risk replacement of mock AI with the real FastAPI AI service

### 18.2 Work Items
- centralize AI base URL/config
- centralize environment toggles
- centralize request models
- centralize response models
- remove temporary hardcoded assumptions
- review admin pages for AI coupling
- review application creation flow for AI coupling
- document integration swap points

### 18.3 Deliverables
- clean AI integration boundary
- config-driven AI service setup
- documented replacement points
- reduced coupling between UI and AI transport details

### 18.4 Acceptance Criteria
- mock AI can be disabled without breaking architecture
- real AI can later be wired through the same interface
- no page directly depends on mock internals
- request and response handling are centralized

### 18.5 Notes
This phase is critical because it protects the project from future rework when the real AI endpoint becomes available.

---

## Phase 10: Testing, Stabilization, and Demo Readiness

### 19.1 Objectives
- validate the whole MVP flow
- ensure the project is demonstrable
- reduce visible defects before submission/demo

### 19.2 Work Items
- test user signup/login flow
- test email verification behavior
- test job browsing and search
- test job details rendering
- test CV upload and storage
- test application creation
- test admin jobs CRUD
- test admin users list
- test admin applications list
- test mock AI analysis result flow
- test role separation
- test unauthorized route access
- test failure cases
- fix defects
- polish final UX states

### 19.3 Deliverables
- stable end-to-end MVP
- validated role-based flows
- validated admin-side analysis flow
- demo-ready product state

### 19.4 Acceptance Criteria
- full user journey works from signup to CV submission
- full admin journey works from login to viewing analysis result
- security boundaries hold under normal UI usage
- mock AI results appear consistently
- no critical blocker remains for demonstration

### 19.5 Final Validation Checklist
- auth works
- email verification enabled
- jobs CRUD works
- user can apply
- CV upload works
- application saved correctly
- ai_status lifecycle works
- analysis result saved correctly
- admin can review results
- access control works
- audit logs recorded
- architecture is ready for real AI replacement

---

## 11. Suggested Execution Order as Small Specs

The project should be executed as multiple smaller specifications.

### Recommended spec sequence
1. foundation-architecture-and-schema
2. auth-and-role-based-access
3. user-job-browsing-pages
4. cv-upload-and-application-flow
5. admin-dashboard-and-jobs-management
6. admin-users-and-applications-review
7. mock-ai-integration-and-analysis-persistence
8. audit-logging-and-security-hardening
9. ai-integration-readiness-refactor
10. testing-and-demo-stabilization

---

## 12. Definition of Done

The implementation is complete when:
- the application delivers all core MVP user and admin workflows
- Supabase auth, database, and storage are fully integrated
- users can browse jobs and apply with CV uploads
- admins can manage jobs and review applications
- mock AI analysis results are persisted and viewable by admin
- security requirements in scope are implemented
- audit logging is present for major actions
- the architecture is prepared for replacing the mock AI service with the real FastAPI AI service with limited localized changes