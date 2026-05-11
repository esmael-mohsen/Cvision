# Implementation Plan: Authentication and Access Control

**Branch**: `02-auth-access-control` | **Date**: 2026-04-08 | **Spec**: [specs/002-auth-access-control/spec.md](spec.md)
**Input**: Feature specification from `/specs/002-auth-access-control/spec.md`       

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

Implement Authentication and Access Control as defined in Phase 2 of docs/implementationPlan.md. This includes user signup/login, admin login (/admin/login), email verification, route protection, and role-based navigation guards using Supabase Auth.

## Technical Context

**Language/Version**: Vanilla HTML/JavaScript (ECMAScript 2021+)
**Primary Dependencies**: Supabase JS v2, Tailwind CSS, routing strategy in vanilla JS (NEEDS CLARIFICATION)
**Storage**: Supabase Auth (PostgreSQL)
**Testing**: NEEDS CLARIFICATION (Mocking/Unit testing for auth states)
**Target Platform**: Web browsers (Chrome, Firefox, Safari, Edge)
**Project Type**: Web Application
**Performance Goals**: Instant UI layout rendering, <500ms API response time
**Constraints**: Hosted-only Supabase Workflow (no local docker), Strict Role Segregation (user vs admin), UI must gracefully handle unverified states
**Scale/Scope**: MVP Phase 2, Two Roles (Admin, Candidate/User), No Account Recovery Flow.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*       

1.  **Strict Role Segregation**: 
    - *Rule*: Standard users must not access admin routes, and admins must use a dedicated `/admin/login`. 
    - *Status*: **PASS**. The spec explicitly enforces `FR-007` (prevent user access to admin routes) and `FR-004` (dedicated `/admin/login`).
2.  **MVP Scope Enforcement**: 
    - *Rule*: Exclude non-critical features from Phase 2.
    - *Status*: **PASS**. Account recovery and forgot password flows are explicitly excluded from this MVP phase.

## Project Structure

### Documentation (this feature)

```text
specs/002-auth-access-control/
├── plan.md              # This file (/speckit.plan command output)       
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
src/
├── src/
│   ├── auth/
│   │   ├── auth-service.js (Supabase wrapper)
│   │   ├── session.js (State management)
│   │   └── routing.js (Navigation guards)
│   ├── ui/
│   │   ├── components/
│   │   │   └── guard.js
│   │   └── pages/
│   │       ├── login.html
│   │       ├── signup.html
│   │       ├── verify.html
│   │       └── admin-login.html
supabase/
└── migrations/
    └── 20260408000008_auth_triggers.sql
```

**Structure Decision**: Selected Option 2 (Web application folder structure combined with Supabase migrations in the backend) adapted for our vanilla JS `src/` hierarchy. Auth logic isolates Supabase bindings in `auth-service.js` while route guards live in `routing.js`.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**     

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| *None*    | *N/A*      | *N/A*                               |
