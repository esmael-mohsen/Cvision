# Implementation Plan: Admin Users and Applications Review

**Branch**: `006-admin-apps-review` | **Date**: 2026-04-10 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/006-admin-apps-review/spec.md`       

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

Deliver a suite of protected pages for administrators to securely list all registered platform users and comprehensively view incoming job applications. The applications view will include a list-filter by job title, a dedicated detail view with native-browser CV viewing integration via signed URLs, and empty layout slots reserved for subsequent Mock AI Analysis results, keeping the scope true to MVP boundaries.

## Technical Context

**Language/Version**: Vanilla HTML/JavaScript (ECMAScript 2021+)
**Primary Dependencies**: Vite, Supabase JS v2, Tailwind CSS
**Storage**: Supabase Auth (Users), Supabase Database (Admin queries), Supabase Storage (CV Viewer)
**Testing**: Manual test suites via Browser
**Target Platform**: Web browser (Desktop-focused admin interface)
**Project Type**: Web Application Dashboard
**Performance Goals**: List loads and filters in <= 1 second.
**Constraints**: Supabase RLS policies required to restrict profiles/applications reads to admins only.
**Scale/Scope**: Single application usage without pagination for MVP.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*       

- **Stable Adapter Pattern & Phased Integration (Isolates AI)**: Pass. Feature only establishes placeholder layouts for AI data without writing embedded AI model calls.
- **Mock-Driven Backend First**: Pass. Focuses on data retrieval before attempting AI.
- **Strict Access Control & Role Segregation**: Pass. RLS guarantees only verified admins hit `/users.html` or `/applications.html`.
- **Strict MVP Scope Limitation**: Pass. Single company only, non-paginated lists, relies on native browser PDF Viewer over complex embedded previewers.

## Project Structure

### Documentation (this feature)

```text
specs/006-admin-apps-review/
|-- plan.md              # This file (/speckit.plan command output)       
|-- research.md          # Phase 0 output (/speckit.plan command)
|-- data-model.md        # Phase 1 output (/speckit.plan command)
|-- quickstart.md        # Phase 1 output (/speckit.plan command)
|-- contracts/           # Phase 1 output (/speckit.plan command)
`-- tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
src/
|-- style.css
|-- vite.config.js
|-- admin-users.html
|-- admin-applications.html
|-- admin-application-details.html
`-- src/
    |-- admin/
    |   |-- users.js
    |   |-- applications.js
    |   `-- application-details.js
    `-- services/
        `-- admin-service.js (or users/apps specific service methods)
```

**Structure Decision**: Standard web application layout scaling the existing Vite rollup multi-page architecture established in previous phases.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**     

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | N/A | N/A |

