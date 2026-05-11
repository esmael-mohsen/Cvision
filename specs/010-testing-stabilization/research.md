# Research: Phase 10 Testing and Demo Strategies

## Needs Clarification Resolution

### 1. E2E Testing Framework
- **Decision**: Playwright (if automated) combined with Manual QA scripts.
- **Rationale**: Playwright supports cross-browser testing for the Vanilla JS frontend and easily handles file uploads (CVs) and Supabase auth states. For the demo, a manual script is fastest to produce.
- **Alternatives considered**: Cypress (good but slower to setup for Edge functions/backend), Selenium (outdated).

### 2. Demo Environment Pre-seeding
- **Decision**: Use Supabase seed.sql or a custom JS seeding script.
- **Rationale**: The specification requires the database to start with "Pre-seeded sample data" (jobs, admin users, some applications). seed.sql is natively supported by the Supabase CLI (supabase db reset).
- **Alternatives considered**: Manual entry before demo (prone to human error).
