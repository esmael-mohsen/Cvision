# Research & Architecture Decisions: Mock AI Integration

## Context
Phase 7 requires integrating a Mock AI service to automatically analyze candidate applications and provide a fit score, strengths, and weaknesses for admin review.

## Decisions

### 1. Data Persistence
- **Decision**: Store AI analysis results as a JSONB column (i_analysis) and an enum/text column (i_status) on the existing pplications table.
- **Rationale**: The AI payload structure might evolve frequently when switching from the mock service to a real LLM provider. Using JSONB avoids rigid schema migrations for every output structure tweak. We don't need complex relational queries against specific arrays of pros/cons.
- **Alternatives considered**: Creating a separate i_analysis relational table with foreign keys, which was rejected as over-engineering for the MVP.

### 2. Service Architecture
- **Decision**: Implement the mock AI service as a Supabase Edge Function.
- **Rationale**: Supabase Edge Functions provide an isolated environment that accurately simulates a real external HTTP integration. This naturally enforces the "Stable Adapter Pattern" defined in our Constitution, making the future transition to a real FastAPI AI service straightforward (just swap the endpoint the webhook calls, or update the Edge Function to proxy the real API).
- **Alternatives considered**: Building it directly into the frontend or a separate Node.js backend module, which would couple the application too tightly to the mock implementation.

### 3. Invocation Trigger
- **Decision**: Trigger the Edge Function automatically via a Supabase Database Webhook on application INSERT.
- **Rationale**: A database webhook is robust and guarantees the AI flow starts immediately after a successful database insertion, regardless of whether the candidate's browser crashes or closes right after submission.
- **Alternatives considered**: Triggering manually from the frontend client-side code, which is prone to failure if network drops after DB save but before the API call.
