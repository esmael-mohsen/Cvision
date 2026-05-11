# Implementation Plan: 005-admin-dashboard-jobs

**Branch**: `005-admin-dashboard-jobs` | **Date**: 2024-04-09 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/005-admin-dashboard-jobs/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

The Admin Dashboard provides a unified interface for HR and system administrators to manage job listings and review candidate applications. It relies on a "Soft-Delete" (archive) approach to preserve historical applications when a job is removed from public view. It is built using Vanilla JS, Tailwind CSS, Vite, and Supabase.

## Technical Context

**Language/Version**: Vanilla HTML/JavaScript (ECMAScript 2021+), CSS (Tailwind)
**Primary Dependencies**: Vite, Supabase JS v2
**Storage**: Supabase DB (PostgreSQL)
**Testing**: Manual E2E
**Target Platform**: Web Browsers
**Project Type**: Single-Page Web Application Dashboard
**Performance Goals**: Dashboard aggregated metrics load in < 1s
**Constraints**: Requires authenticated Admin session via Supabase Auth
**Scale/Scope**: Single company admin panel (~10s of admins max), < 10,000 application records

## Constitution Check

*GATE: Passed. Complies with Strict Access Control & Role Segregation (Dashboard only loads for 'admin' role). MVP Scope is strictly enforced by simple counting mechanisms without complex analytics.*

### Documentation (this feature)

```text
specs/[###-feature]/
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
├── admin-dashboard.html   # Main Dashboard Entry
├── admin-jobs.html        # Job Management Table
└── src/
    └── admin/
        ├── dashboard.js   # Dashboard logic and Supabase metric calls
        └── jobs.js        # Job listing and Soft-Delete logic
```

**Structure Decision**: Selected standard SPA routing. We isolated the admin specific HTML files at the root level and created an `admin` subdirectory inside `src/` inside the JS environment to keep the codebase clean and isolated from public access workflows.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**     

N/A
