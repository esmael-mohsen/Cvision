# Phase 9: Quickstart

## AI Refactoring

To quickly test the environment variables configuration that determines AI processing during local development, use the Supabase CLI secrets configuration:

``bash
# For local Deno testing without restarting the main suite
supabase secrets set USE_MOCK_AI=true
supabase secrets set MOCK_AI_DELAY_MS=2500

# Testing the new external mock adapter (via placeholder API)
supabase secrets set USE_MOCK_AI=false
supabase secrets set AI_API_BASE_URL="http://localhost:8000/api/v1/analyze"
supabase secrets set AI_API_TOKEN="sk-mock-key-dev"
``

Then invoke your development environment webhooks to trigger Supabase edge function events naturally.


## Codebase Swap Points

To verify the real FastAPI connection and complete the swap, check the following key areas:

1. **Adapter Switch**: Ensure USE_MOCK_AI=false in supabase/functions/process_application/.env and production configs.
2. **AI Adapter Request**: supabase/functions/process_application/ai_adapter.ts -> etchRealAiAnalysis correctly targets actual FastAPI endpoints, properly sends bearer tokens, and matches real JSON data signatures.
3. **Webhook Verification**: Confirm supabase/functions/process_application/index.ts is calling the adapter, handling HTTP error strings properly to avoid silent UI failures.
4. **Admin UI Output**: Check src/src/admin/application-details.js -> enderAiInsights correctly maps string arrays inside UI lists, processing strengths and weaknesses instead of raw strings.
5. **Rate Limiting**: Add production values for AbortSignal.timeout(30000) timeouts inside etchRealAiAnalysis if the model routinely exceeds them.
