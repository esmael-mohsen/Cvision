# Implementation Tasks: Audit Logging and Security Hardening

**Feature**: Audit Logging and Security Hardening
**Branch**: `008-audit-logging-security`
**Date**: 2026-04-11

## Overview
This builds upon Phase 8 for comprehensive Audit Logging and Strict Route/Data Isolation using Supabase native PostgreSQL triggers and Row Level Security (RLS) policies.

## Phase 1: Setup

- [x] T001 Create Supabase migration file for audit logging and RLS `backend/supabase/migrations/20260411_audit_logs_and_rls.sql`
- [x] T002 Update `frontend/src/services/auditService.js` to handle frontend-initiated logs (like auth failures)

## Phase 2: Foundational

- [x] T003 Write SQL setup for the `audit_logs` table and its immutable-by-default structure in `backend/supabase/migrations/20260411_audit_logs_and_rls.sql`
- [x] T004 Create `frontend/src/auth/authGuard.js` for generic frontend route guarding

## Phase 3: User Story 1 - Comprehensive Audit Traceability

**Goal**: Automatically record a secure trail of critical business and security events.

- [x] T005 [P] [US1] Create PostgreSQL trigger for `auth.users` insertions (Signups) in `backend/supabase/migrations/20260411_audit_logs_and_rls.sql`
- [x] T006 [P] [US1] Add login success/failure logging to the frontend auth flow in `frontend/src/services/auth.js` calling the database/service
- [x] T007 [P] [US1] Create PostgreSQL trigger for `jobs` modifications (Create, Edit, Delete) in `backend/supabase/migrations/20260411_audit_logs_and_rls.sql`
- [x] T008 [P] [US1] Create PostgreSQL trigger for `applications` insertions in `backend/supabase/migrations/20260411_audit_logs_and_rls.sql`
- [x] T009 [US1] Integrate `auditService.js` call in the AI analysis view handler (`frontend/src/admin/application-details.js` or equivalent) to log when an admin views AI results

## Phase 4: User Story 2 - Strict Route and Data Isolation

**Goal**: Strictly enforce access permissions, preventing unauthorized direct or frontend access.

- [x] T010 [P] [US2] Implement frontend redirection logic for unauthenticated visitors in `frontend/src/auth/authGuard.js` applied to protected routes
- [x] T011 [P] [US2] Implement frontend role-checking logic in `frontend/src/auth/authGuard.js` preventing candidates from loading admin pages
- [x] T012 [P] [US2] Define RLS policies on the `jobs` table allowing Admin full access, Candidate read-only in `backend/supabase/migrations/20260411_audit_logs_and_rls.sql`
- [x] T013 [P] [US2] Define RLS policies on the `applications` table restricting Candidates to their own records via `auth.uid()` in `backend/supabase/migrations/20260411_audit_logs_and_rls.sql`

## Phase 5: User Story 3 - Audit Log Review

**Goal**: Allow administrators to retrieve audit logs for compliance querying.

- [x] T014 [US3] Ensure RLS policy on the `audit_logs` table allows Admins to `SELECT` logs while remaining `INSERT`-only for everyone in `backend/supabase/migrations/20260411_audit_logs_and_rls.sql`

## Phase 6: Polish

- [x] T015 Run `supabase db push` or `supabase db reset` locally to test migrations
- [x] T016 Run manual Quickstart verification scripts to test RLS boundaries 
- [x] T017 [US1] Manually measure latency of tracked actions to verify overhead is <50ms (SC-003)

## Dependencies

- US1 (SQL Tracking) -> Foundational Table setup
- US2 (Isolation) -> Foundational Route Guard setup
- All phases can be run concurrently matching their [P] tags, particularly SQL migrations vs frontend `authGuard.js` implementation.

## Implementation Strategy
Start by scaffolding the `audit_logs` table schema in SQL, followed by the triggers for standard entity operations, enforcing immutability. Concurrently build out the frontend guard wrappers to secure navigation. Finally, push the migrations and run comprehensive identity impersonation tests using the quickstart scenarios.