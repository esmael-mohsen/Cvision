# Data Model: Phase 9 (AI Integration Readiness Refactor)

## Schema Updates

No new database tables or columns are introduced in this phase. The existing job_applications columns i_status and i_analysis will remain identical to minimize schema impact during the transition.

## Key Changes in Deno Application State
### AI Configuration Environment Wrapper

- **AI_API_BASE_URL** (string | undefined): Endpoint to the remote FastAPI AI model.
- **AI_API_TOKEN** (string | undefined): Authorization secret for the API endpoint.
- **USE_MOCK_AI** (boolean): Flag directing the logic execution to the internal procedural simulator.

