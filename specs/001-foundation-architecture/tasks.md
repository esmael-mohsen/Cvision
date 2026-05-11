---
description: "Task list template for feature implementation"
---

# Tasks: Foundation and Architecture

**Input**: Design documents from /specs/001-foundation-architecture/
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: The examples below include test tasks. Tests are optional and should be included only when explicitly requested in the feature specification.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Phase 1: Setup

- [X] T001 Initialize the project repository with Vite, HTML, Tailwind CSS, and Vanilla JS scaffolding in src/ directory
- [X] T002 Configure Supabase CLI for hosted project usage (cloud-only) using supabase link and remote credentials
- [X] T003 Create .env.example file in project root with SUPABASE_URL, SUPABASE_ANON_KEY, and MOCK_AI_MODE=true variables

## Phase 2: Foundational

- [X] T004 Create database entity relationship diagram or validation script at docs/schema-diagram.md to aid with table setups
- [X] T004a Document the mock-to-real AI replacement strategy at docs/ai-transition-strategy.md to satisfy FR-006

## Phase 3: Core Data Persistence Preparation (US1) - Priority: P1

- [X] T005 [US1] Create migration file to set up profiles table with role text constraint in supabase/migrations/20260408000001_create_profiles.sql
- [X] T006 [P] [US1] Create migration file to set up jobs table in supabase/migrations/20260408000002_create_jobs.sql
- [X] T007 [P] [US1] Create migration file to set up applications table in supabase/migrations/20260408000003_create_applications.sql
- [X] T008 [P] [US1] Create migration file to set up analysis_results table and audit_logs table in supabase/migrations/20260408000004_create_results_and_logs.sql
- [X] T009 [P] [US1] Create migration file to set up resumes storage bucket with upload restrictions in supabase/migrations/20260408000005_create_storage.sql

## Phase 4: Access Control and Route Mapping (US2) - Priority: P1

- [X] T010 [US2] Document application route map dividing endpoints into Public, User, and Admin spaces at docs/route-map.md
- [X] T011 [P] [US2] Add RLS policies limiting table access based on the role column (profiles, jobs, applications) to supabase/migrations/20260408000006_rls_policies.sql

## Phase 5: AI Integration Contract (US3) - Priority: P2

- [X] T012 [US3] Create Supabase Edge Function stub handle_ai_response at supabase/functions/handle_ai_response/index.ts
- [X] T013 [P] [US3] Create database webhook trigger to invoke the AI Edge Function upon applications inserts in supabase/migrations/20260408000007_ai_webhook.sql
- [X] T014 [P] [US3] Create client-side AI mock interface simulating standard responses matching mock-ai-api.md at src/services/mock_ai_adapter.js
- [X] T014a [P] [US3] Document API structure for an Admin Retry AI Analysis endpoint in contracts/mock-ai-api.md to satisfy FR-007 (UI implementation deferred to Phase 4)

## Phase 6: Polish and Cross-Cutting Concerns

- [X] T015 Verify all migrations, RLS policies, and triggers against hosted Supabase using Dashboard SQL Editor or supabase db push
- [X] T016 Write dummy data seeding script for US1 data validation at supabase/seed.sql

## Dependencies and Execution Order

- Phase 1 and 2 must be sequentially executed to scaffold the environment.
- Phase 3 table migrations (T005-T009) can be authored in parallel but should be applied sequentially.
- Phase 4 RLS policies (T011) depend on T005 Phase 3 being complete.
- Phase 5 AI trigger (T013) depends on T007 (applications table exists).
- Phase 6 (T015-T016) testing requires all previous phases.

## Parallel Execution Examples

- Setup time: T005 (profiles schema), T006 (jobs schema), and T010 (route map documentation) can be tackled concurrently by multiple developers.
- Contract implementation: while one dev sets up the Supabase Edge Function stub (T012), another handles the client-side mock AI adapter (T014).
