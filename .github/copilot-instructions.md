# CVision Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-04-12

## Active Technologies
- Vanilla HTML/JavaScript (ECMAScript 2021+) + Supabase JS v2, Tailwind CSS, routing strategy in vanilla JS (NEEDS CLARIFICATION) (002-auth-access-control)
- Supabase Auth (PostgreSQL) (002-auth-access-control)
- Vanilla HTML/JavaScript (ECMAScript 2021+), CSS (Tailwind) + Vite, Supabase JS v2 (003-job-browsing)
- Supabase DB (PostgreSQL) (003-job-browsing)
- Vanilla HTML/JavaScript (ECMAScript 2021+), CSS (Tailwind) + Vite + Supabase JS v2 (004-cv-upload-flow)
- Supabase Storage (CV files) and Supabase DB (applications table) (004-cv-upload-flow)
- Vanilla HTML/JavaScript (ECMAScript 2021+) + Vite, Supabase JS v2, Tailwind CSS (006-admin-apps-review)
- Supabase Auth (Users), Supabase Database (Admin queries), Supabase Storage (CV Viewer) (006-admin-apps-review)
- [if applicable, e.g., PostgreSQL, CoreData, files or N/A] (007-mock-ai-integration)
- HTML, Vanilla JavaScript (ES2021+), Deno (Edge Functions) + Supabase JS v2, Supabase Edge Functions, Tailwind CSS, Vite (007-mock-ai-integration)
- PostgreSQL (Supabase) via JSONB column (007-mock-ai-integration)
- HTML, Vanilla JavaScript (ES2021+), CSS (Tailwind) + Vite, Supabase JS v2 + Supabase Auth, Supabase DB (PostgreSQL) (008-audit-logging-security)
- HTML, Vanilla JavaScript (ES2021+), Deno (Edge Functions) + Supabase JS v2 + Supabase Edge Functions, Tailwind CSS, Vite (009-ai-refactor)
- Vanilla JS (ES2021+), Deno + Supabase JS v2, Vite, Tailwind CSS (010-testing-stabilization)
- PostgreSQL (Supabase DB), Supabase Storage (010-testing-stabilization)

- [e.g., Python 3.11, Swift 5.9, Rust 1.75 or NEEDS CLARIFICATION] + [e.g., FastAPI, UIKit, LLVM or NEEDS CLARIFICATION] (001-foundation-architecture)

## Project Structure

```text
backend/
frontend/
tests/
```

## Commands

cd src; pytest; ruff check .

## Code Style

[e.g., Python 3.11, Swift 5.9, Rust 1.75 or NEEDS CLARIFICATION]: Follow standard conventions

## Recent Changes
- 010-testing-stabilization: Added Vanilla JS (ES2021+), Deno + Supabase JS v2, Vite, Tailwind CSS
- 009-ai-refactor: Added HTML, Vanilla JavaScript (ES2021+), Deno (Edge Functions) + Supabase JS v2 + Supabase Edge Functions, Tailwind CSS, Vite
- 008-audit-logging-security: Added HTML, Vanilla JavaScript (ES2021+), CSS (Tailwind) + Vite, Supabase JS v2 + Supabase Auth, Supabase DB (PostgreSQL)


<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
