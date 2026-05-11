<!--
Sync Impact Report:
Version: 0.0.0 -> 1.0.0
Modified Principles:
  - [PRINCIPLE_1_NAME] -> Stable Adapter Pattern & Phased Integration
  - [PRINCIPLE_2_NAME] -> Mock-Driven Backend First
  - [PRINCIPLE_3_NAME] -> Strict Access Control & Role Segregation
  - [PRINCIPLE_4_NAME] -> Strict MVP Scope Limitation
Removed Principles:
  - [PRINCIPLE_5_NAME] -> Removed (not applicable)
Updated Sections:
  - Added "Architecture Constraints"
  - Added "Delivery Phases"
Templates Updated:
  - ✅ spec-template.md verified (No mandatory sections removed, MVP scope aligns with independent feature slices)
  - ✅ plan-template.md verified (Constitution check aligns with adapter-based architecture)
  - ✅ tasks-template.md verified (Tasks can be categorized by Frontend/Backend/AI Mock domains)
-->
# CVision Constitution

## Core Principles

### I. Stable Adapter Pattern & Phased Integration
The system architecture MUST isolate AI functionality. The frontend and backend MUST NOT depend directly on hardcoded AI logic. All AI integration MUST go through a single abstraction/adapter layer to ensure the transition from the mock AI service to the real FastAPI-based AI service requires minimal code changes.

### II. Mock-Driven Backend First
Because the real AI model evaluation takes longer, development MUST utilize a mock AI API with a stable response contract. This ensures frontend and backend delivery is never blocked by AI completion. The mocked AI must simulate real response behavior (match_score, predicted_level, strengths, weaknesses, ranking_score).

### III. Strict Access Control & Role Segregation
The platform supports exactly two actor types (User, Admin). Role boundaries are absolute: Users can apply and view jobs; Admins can manage jobs, view applications, and see AI analysis results. Users MUST NEVER see AI assessment matching or other candidates' data. All critical actions MUST be logged (Audit Logging).

### IV. Strict MVP Scope Limitation
The project is a one-month MVP with constrained scope. Multi-company support, candidate-visible results, complex HR workflows, notifications, real-time chat, and payment systems are permanently out-of-scope for this phase. Development MUST NOT exceed these boundaries.

## Architecture Constraints

The technology stack is restricted to:
- **Frontend**: HTML, Tailwind CSS, JavaScript.
- **Backend Platform**: Supabase Auth, DB, and Storage.
- **AI Layer / Integration**: Adapter pattern connecting to a Mock API now, swapping to real FastAPI later.

## Delivery Phases

The project flow MUST be enforced as:
1. Core foundations & Architecture
2. Authentication & Protected Routes
3. User Flow (Browsing & Applications)
4. Admin Flow (Management & Results)
5. Storage & Processing Pipeline
6. Mock AI Integration
7. Audit Logging
8. AI Integration Readiness (centralizing config)
9. Testing / Final Stabilization

## Governance

Amendments require documentation, approval, and migration plans for dependent layers. All Pull Requests MUST be reviewed for strict adherence to the MVP scope, proper role isolation, and ensuring AI logic remains decoupled in its adapter.

**Version**: 1.0.0 | **Ratified**: 2026-04-08 | **Last Amended**: 2026-04-08
