# Implementation Tasks: AI Integration Readiness Refactor

## Phase 1: Setup
**Goal**: Initialize the environment and foundational module files.
- [x] T001 Create the adapter module skeleton and Deno config bindings in supabase/functions/process_application/ai_adapter.ts

## Phase 2: Foundational
**Goal**: Define the centralized types and abstraction interfaces to unblock stories.
- [x] T002 Implement normalized AI Request and Response type interfaces in supabase/functions/process_application/ai_adapter.ts according to contracts/ai-api.md

## Phase 3: User Story 1 (Environment-Driven Service Toggle)
**Goal**: Enable seamless toggling between Mock AI and Real AI using environment variables.
- [x] T003 [US1] Move the existing inline mock AI generation (buildMockAnalysis) into supabase/functions/process_application/ai_adapter.ts
- [x] T004 [P] [US1] Implement external AI fetch request logic using Deno fetch with a 30-second AbortSignal timeout, wrapped in try/catch to return a standardized failure state on timeout or network error in supabase/functions/process_application/ai_adapter.ts
- [x] T005 [US1] Implement processAiAnalysis routing toggle logic based on USE_MOCK_AI environment variable in supabase/functions/process_application/ai_adapter.ts
- [x] T011 [US1] Explicitly log which AI adapter mode (Mock vs. Remote HTTP) is active during a processing cycle in supabase/functions/process_application/ai_adapter.ts

## Phase 4: User Story 3 (Centralized Integration Contract)
**Goal**: Decouple the webhook processing triggers from payload construction and parsing.
- [x] T006 [US3] Refactor webhook handler to import and invoke the centralized AI adapter, removing inline payload construction in supabase/functions/process_application/index.ts
- [x] T013 [P] [US3] Implement strict response parser validation after the fetch request to reject or normalize malformed responses safely with default fallbacks in supabase/functions/process_application/ai_adapter.ts
- [x] T007 [P] [US3] Deprecate or refactor the legacy webhook handler in supabase/functions/handle_ai_response/index.ts to rely on the centralized AI adapter

## Phase 5: User Story 2 (Resilient Admin Review Experience)
**Goal**: Guarantee UI stability during mock-to-real transitions.
- [x] T008 [US2] Validate and ensure admin UI relies strictly on the unified jsonb analysis structure with no legacy hardcoded mock fields in src/ui/pages/admin-application-details.js
- [x] T009 [P] [US2] Update the admin analysis viewer to handle potential fallback or network timeout properties added by the new fetch adapter in src/ui/pages/admin-application-details.js

## Phase 6: Polish
**Goal**: Ensure local environment configurations are documented and deployment scripts are ready.
- [x] T010 [P] Add placeholder AI integration variables and mock configurations to local testing instructions in specs/009-ai-refactor/quickstart.md
- [x] T012 [P] Document exact codebase swap points where the real FastAPI connection needs to be verified in specs/009-ai-refactor/quickstart.md

## Dependencies
- Phase 1 & 2 must be completed before implementing any feature logic.
- Phase 4 (US3) depends on the completion of the shared logic in Phase 3 (US1).
- Phase 5 (US2 UI Validation) can safely run in parallel with the backend rewrites in Phase 3 & 4.

## Implementation Strategy
- **MVP First**: Complete Phase 1-4 first to ensure the edge functions invoke the shared adapter correctly using USE_MOCK_AI=true.
- **Incremental Delivery**: Once the edge function changes are validated, ensure the frontend (US2) is fully aligned.
