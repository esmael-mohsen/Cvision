# Mock-to-Real AI Transition Strategy

This document satisfies FR-006 by defining how CVision will replace the mock AI implementation with the real FastAPI AI service using localized changes only.

## Goal

Keep all frontend and database workflows stable while swapping only the AI integration layer.

## Current State (Mock)

- Trigger source: database insert into `applications`.
- Trigger mechanism: Supabase webhook or Edge Function.
- Service target: mock AI endpoint.
- Output persistence: normalized data written to `analysis_results` and `applications.ai_status`.

## Future State (Real FastAPI)

- Trigger source remains unchanged.
- Trigger mechanism remains unchanged.
- Service target changes to real FastAPI AI endpoint.
- Persistence format remains unchanged.

## Non-Negotiable Contract Rules

- Request contract must remain stable at the adapter boundary.
- Response parser must always normalize to:
  - `match_score`
  - `predicted_level`
  - `strengths`
  - `weaknesses`
  - `ranking_score`
  - `processed_at`
  - `status`
- UI and database layers must not parse raw provider-specific fields directly.

## Components That Can Change

- AI base URL and credentials.
- Adapter implementation details.
- Request mapper internals.
- Response parser internals.

## Components That Must Not Change

- Page-level integration points.
- Database schema for `analysis_results` and `applications.ai_status`.
- Application flow from upload to admin review.
- Role-based visibility rules.

## Configuration Contract

Use centralized environment variables only:

- `AI_BASE_URL`
- `AI_MODE` (`mock` or `real`)
- `AI_TIMEOUT_MS`

## Swap Procedure

1. Add FastAPI endpoint URL and credentials to environment.
2. Implement a new adapter class for the real API.
3. Keep the same adapter interface and output shape.
4. Switch `AI_MODE` from `mock` to `real` in environment.
5. Run regression checks on:
   - successful analysis flow
   - failed analysis flow
   - admin result visibility
   - retry behavior for `failed` status

## Rollback Plan

- Revert `AI_MODE` to `mock`.
- Keep existing request and response contracts unchanged.
- Re-run processing for failed records if needed.

## Acceptance Criteria

- Switching providers requires no UI file changes.
- Switching providers requires no schema migration.
- Only adapter/config layers are modified.
- Admin views continue to consume the same normalized result format.
