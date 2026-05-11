---
description: "Task list template for feature implementation"
---

# Tasks: Authentication and Access Control

**Input**: Design documents from `/specs/002-auth-access-control/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md

**Tests**: Tests are OPTIONAL. For this MVP framework, auth flows will be validated via manual E2E browser testing against the hosted Supabase instance as defined in quickstart.md.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure for the authentication and routing abstractions.

- [X] T001 Initialize `src/src/auth/auth-service.js` to serve as the Supabase authentication wrapper
- [X] T002 Initialize `src/src/auth/session.js` to manage the local application session state
- [X] T003 Initialize `src/src/auth/routing.js` to handle client-side history API routing and interception
- [X] T004 Initialize `src/src/ui/components/guard.js` for route protection logic

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented.

- [X] T005 Create database migration for auth trigger at `supabase/migrations/20260408000008_auth_triggers.sql` (Creates `handle_new_user()` and binds to `on_auth_user_created`)
- [X] T005b Create database migration for auth audit logging to track authentication and role events in `public.audit_logs`
- [X] T006 [P] Implement Supabase Auth wrapper methods in `src/src/auth/auth-service.js` (signUp, signIn, signOut, getSession, getCurrentRole)
- [X] T007 [P] Implement global session manager in `src/src/auth/session.js`
- [X] T008 Implement Vanilla JS history router in `src/src/auth/routing.js` utilizing `session.js` state

**Checkpoint**: Foundation ready - Database triggers exist to populate `public.profiles` automatically, and the client-side session/routing utilities are prepared.

---

## Phase 3: User Story 1 - User Signup and Email Verification (Priority: P1)

**Goal**: As a new applicant, I want to create an account and verify my email so that I can securely apply for jobs.

**Independent Test**: Can be fully tested by registering a new email, receiving the verification link, and successfully confirming the account.

### Implementation for User Story 1

- [X] T009 [P] [US1] Create UI structure for signup page in `src/src/ui/pages/signup.html`
- [X] T010 [US1] Implement user signup form integration calling `auth-service.js` in `src/src/ui/pages/signup.js`
- [X] T011 [P] [US1] Create dedicated 'Verify your email' UI page in `src/src/ui/pages/verify.html`
- [X] T012 [US1] Add success redirection logic in `signup.js` to navigate to `/verify.html` upon successful registration

**Checkpoint**: At this point, new users can sign up, their profile is automatically generated in `public.profiles` via DB trigger, they see the dedicated verification screen, and Supabase sends a confirmation email.

---

## Phase 4: User Story 2 - User Login and Route Access (Priority: P1)

**Goal**: As a verified user, I want to log in and access candidate-specific pages while being prevented from accessing admin areas.

**Independent Test**: Can be tested by logging in as a standard user, navigating to allowed pages, and attempting to access restricted URLs directly.

### Implementation for User Story 2

- [X] T013 [P] [US2] Create User Login UI structure in `src/src/ui/pages/login.html`
- [X] T014 [US2] Implement user login authentication via `auth-service.js` in `src/src/ui/pages/login.js`
- [X] T015 [US2] Configure the route guard definitions for protected applicant routes in `src/src/ui/components/guard.js` (redirects unauthenticated access to `/login.html` by default)
- [X] T016 [US2] Update `src/src/auth/routing.js` to intercept unauthorized standard user access to admin routes and safely redirect them home

**Checkpoint**: Verified users can now successfully establish a session, and unauthorized users are blocked from protected routes.

---

## Phase 5: User Story 3 - Admin Login and Restricted Access (Priority: P1)

**Goal**: As an administrator, I want to securely log in so that I can manage jobs and review candidate applications without standard users accessing my tools.

**Independent Test**: Can be tested by logging in with admin credentials and verifying access to the admin dashboard, while ensuring standard users cannot reach it.

### Implementation for User Story 3

- [X] T017 [P] [US3] Create dedicated Admin Login UI structure in `src/src/ui/pages/admin-login.html`
- [X] T018 [US3] Implement admin login logic in `src/src/ui/pages/admin-login.js` ensuring successful authentication
- [X] T019 [US3] Implement role validation post-login by fetching role from `public.profiles` (via `auth-service.js`) to enforce that only users with the `admin` role can complete the `/admin/login` flow
- [X] T020 [US3] Implement global explicit logout function in `auth-service.js` and hook its handler conceptually (e.g., making it available to the navigation UI)
- [X] T020b [US3] Add a clear Logout button/action to the main navigation UI shell binding to the `auth-service.js` logout function

**Checkpoint**: Admins can securely log into their dedicated section and users lacking the admin role are strictly denied via DB Role validation.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [X] T021 [P] Ensure error states boundaries (e.g. incorrect password, unverified email) reflect gracefully on `login.html` and `signup.html`
- [X] T022 Wire the navigation router fallback to properly render a 404 block or home redirect for unresolved routes
- [X] T023 Manually verify standard and admin flows against the remote hosted Supabase instance

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - Phase 3, 4, 5 can then be orchestrated iteratively.

### User Story Dependencies

- **US1 (Signup)**: Blocks full manual E2E validation of US2, but implementation is independent.
- **US2 (Login Users)**: Can be implemented parallel to US1. Blocks manual route validation.
- **US3 (Admin Login)**: Mostly independent but shares routing guard concepts with US2.

### Parallel Opportunities

- **T001 - T004**: Client scaffold files can be authored simultaneously.
- **T009 & T011**: Signup Page and Verify email template UI can be built while backend migration **T005** is being scripted.
- **T017**: Admin login views can be drafted simultaneously with User login **T013**.
