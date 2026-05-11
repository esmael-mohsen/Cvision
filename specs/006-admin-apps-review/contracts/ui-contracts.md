# Interface Contracts: Application Details and User Lists

## API Contracts: UI Data Fetching
No external APIs for this phase, solely Supabase JS SDK. 
- `supabase.from("applications").select("*, profiles(*), jobs(*)")`
- `supabase.from("profiles").select("*").order("created_at")`
- `supabase.storage.from("cvs").createSignedUrl(fileName, 60)`

## Placeholder Contracts for AI Module
The AI integration layer will provide:
- `match_score`: UI element mapped cleanly to expected 0-100 float.
- `predicted_level`: UI mapping for categorical output (`Junior`, `Mid`, `Senior`, `Executive`).
- `strengths`, `weaknesses`: Structured string blocks/lists.
