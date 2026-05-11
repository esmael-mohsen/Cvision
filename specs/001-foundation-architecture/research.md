# Research: Foundation and Architecture

## Technology Choices & Patterns

**Decision 1: Storage Strategy for CVs**
- **Decision**: Put all CVs in a single private Supabase Storage bucket named esumes, using folder paths cvs/{user_id}/{application_id}/cv_{timestamp}.pdf.
- **Rationale**: Isolating CVs into user-specific paths allows easy RLS (Row Level Security) rules where users can only read their own folder, but admins bypass it to read all folders.
- **Alternatives**: A bucket per job (too hard to manage), storing file binary in DB (bad performance and cost).

**Decision 2: Mock AI Trigger Mechanism**
- **Decision**: Trigger Mock AI via Supabase Database Webhook invoking a Supabase Edge Function on INSERT to the pplications table.
- **Rationale**: Removes processing lag from the frontend, decouples the UI from the AI service, and accurately simulates a real backend architecture. In the future, the Edge Function can just call the real FastAPI URL.
- **Alternatives**: Client-side fetch (insecure, blocking), CRON jobs (complex scheduling, slower feedback loop).

**Decision 3: Role Management**
- **Decision**: A ole text column on the profiles table: 'user' or 'admin'.
- **Rationale**: Easy to query in Postgres RLS policies (e.g., (select role from profiles where id = auth.uid()) = 'admin').
- **Alternatives**: Custom JWT claims (more secure but complex to set up/sync for a 1-month MVP).
