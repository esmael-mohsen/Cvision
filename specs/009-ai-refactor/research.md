# Research

## Needs Clarification: Testing Strategy for Deno Edge Functions

**Decision**: Use built-in deno test for any pure AI Adapter logic, and manual integration testing via the provided UI application and mock AI fallback.
**Rationale**: Supabase Edge Functions employ the standard Deno runtime, where the built-in Deno.test and assertions (https://deno.land/std/testing/asserts.ts) are officially supported and idiomatic. Since this is an MVP, setting up purely internal testing via deno test against pure adapter components minimizes setup overhead while isolating business logic testing from external dependencies. A full integration testing suite is out of scope.
**Alternatives Considered**: Jest or Vitest; rejected due to the requirement of Node.js ecosystem tooling instead of Deno's native tooling.

## API Integration Architecture: Deno Fetch

**Decision**: Use native etch combined with an AbortController mapped to the 30-second timeout specified by the user.
**Rationale**: The modern built-in Deno etch fully supports AbortSignal.timeout(30000), offering clean network boundary timeouts without third-party HTTP client bloat (like Axios or Ky). 

