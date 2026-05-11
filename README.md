# CVision

CVision is an AI-assisted hiring platform that helps teams manage job postings, collect candidate applications, and process CVs through a secure review workflow powered by Supabase and Edge Functions.

## Overview

CVision combines a candidate-facing experience with an admin workspace:

- Candidates can sign up, verify their account, browse open jobs, apply, and track their submitted applications.
- Administrators can manage jobs, review applicants, inspect uploaded CVs, monitor platform activity, and work with AI-generated analysis results.
- AI processing is orchestrated through Supabase Edge Functions, with support for both mock mode and a real external AI API.

## Core Features

- Role-based authentication for candidate and admin portals
- Public landing page and candidate onboarding flow
- Job discovery with filtering and protected job detail/application routes
- CV upload and application submission flow backed by Supabase Storage
- Admin dashboard with operational metrics and application visibility
- Job management for create, update, archive, and lifecycle monitoring
- AI analysis pipeline using Supabase Edge Functions
- Security-first architecture with RLS, private storage, signed URLs, and route guards

## Tech Stack

- Frontend: Vite, Vanilla JavaScript, Tailwind CSS
- Backend Platform: Supabase Auth, Postgres, Storage, Row Level Security
- Serverless Logic: Supabase Edge Functions with Deno/TypeScript
- AI Integration: Mock AI mode or external FastAPI-compatible AI service
- Tooling: Node.js, npm, Supabase CLI

## Architecture

### Frontend

The UI lives in [`src/`](./src) and serves both candidate and admin experiences through multiple HTML entry points and modular client-side scripts.

### Backend

Supabase provides:

- Authentication and session handling
- PostgreSQL tables, policies, and migrations
- Private CV storage
- Edge Functions for asynchronous AI processing

### AI Flow

The main AI processing flow is implemented in:

- [`supabase/functions/process_application`](./supabase/functions/process_application)
- [`supabase/functions/handle_ai_response`](./supabase/functions/handle_ai_response)

The platform can:

- stay in mock mode for safe local development and testing
- call a remote AI API through a secure server-to-server adapter
- normalize AI output and persist analysis back into application records

## Project Structure

```text
CVision/
|-- docs/                     # Technical references, architecture, security, and integration notes
|-- scripts/                  # Utility and benchmark scripts
|-- specs/                    # Product specs, plans, tasks, and research notes
|-- src/                      # Frontend app (Vite + Tailwind + browser pages)
|-- supabase/
|   |-- functions/            # Edge Functions for AI processing
|   |-- migrations/           # Hosted database migrations
|   `-- seed.sql              # Optional seed data
|-- .env.example              # Frontend environment template
`-- package.json              # Root utility scripts
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm
- Supabase CLI
- A hosted Supabase project

### 1. Configure Environment Variables

Copy the example file and fill in your hosted Supabase credentials:

```bash
cp .env.example .env
```

PowerShell alternative:

```powershell
Copy-Item .env.example .env
```

Required values:

```env
SUPABASE_URL=https://<your-project-ref>.supabase.co
SUPABASE_ANON_KEY=<your-anon-key>
```

### 2. Install Frontend Dependencies

```bash
cd src
npm install
```

Optional root dependencies for utility scripts:

```bash
cd ..
npm install
```

### 3. Link the Repository to Supabase

This repository is configured for hosted Supabase only.

```bash
supabase login
supabase link --project-ref <your-project-ref>
supabase db push
```

Important:

- Do not run `supabase start`
- Do not run `supabase db reset`
- Do not use local Supabase Docker containers for this project

### 4. Run the Frontend

```bash
cd src
npm run dev
```

### 5. Deploy Edge Functions (if needed)

```bash
supabase functions deploy process_application --project-ref <your-project-ref>
supabase functions deploy handle_ai_response --project-ref <your-project-ref>
```

## AI Configuration

AI mode is controlled through Supabase Edge Function secrets, not the frontend `.env`.

### Mock Mode

Mock mode is the default fallback used for development and UI testing.

### Real AI Mode

To connect a real AI service:

```bash
supabase secrets set USE_MOCK_AI="false" --project-ref <your-project-ref>
supabase secrets set AI_API_BASE_URL="https://your-ai-service.example.com" --project-ref <your-project-ref>
supabase secrets set AI_API_TOKEN="your-secure-token" --project-ref <your-project-ref>
```

After updating secrets, redeploy the relevant function:

```bash
supabase functions deploy process_application --project-ref <your-project-ref>
```

See [`docs/ai-api-integration.md`](./docs/ai-api-integration.md) and [`docs/apiIntegration.md`](./docs/apiIntegration.md) for the full contract.

## Main Routes

### Candidate Routes

- `/` or `/index.html` - landing page
- `/signup.html` - account creation
- `/login.html` - login
- `/verify.html` - email verification guidance
- `/jobs.html` - jobs listing
- `/job-details.html` - job details
- `/applications.html` - submitted applications
- `/profile.html` - candidate profile

### Admin Routes

- `/admin-login.html` - admin login
- `/admin-dashboard.html` - metrics and operational overview
- `/admin-jobs.html` - jobs management
- `/admin-applications.html` - application review
- `/admin-application-details.html` - single application review
- `/admin-users.html` - user directory

## Security Highlights

- Separate session storage keys for candidate and admin portals
- Route guards for authenticated and admin-only pages
- Supabase Row Level Security for data protection
- Private CV storage with signed URL access for review
- Backend-side AI calls to avoid exposing AI credentials in the browser

## Useful Commands

From `src/`:

```bash
npm run dev
npm run build
npm run preview
```

From the repository root:

```bash
npm run benchmark:sc003
```

## Documentation

- [`docs/cloud-only-supabase-workflow.md`](./docs/cloud-only-supabase-workflow.md)
- [`docs/security.md`](./docs/security.md)
- [`docs/route-map.md`](./docs/route-map.md)
- [`docs/ai-api-integration.md`](./docs/ai-api-integration.md)
- [`docs/apiIntegration.md`](./docs/apiIntegration.md)
- [`docs/schema-diagram.md`](./docs/schema-diagram.md)

## Status

CVision is under active development, with product specifications, implementation plans, and stabilization work tracked inside the [`specs/`](./specs) directory.

## License

No license has been added yet. If you plan to publish this repository publicly, add a license file before release.
