# Data Model: Phase 10 Pre-Seeding

No new schema changes are introduced. This phase relies on existing entities for pre-seeding.

## Entities to Seed

- **auth.users**: 
  - 1 x Admin User
  - 2 x Applicant Users
- **public.jobs**:
  - 3 x Open job postings with detailed descriptions.
- **public.job_applications**:
  - 2 x Existing applications tied to the seeded applicants and jobs.
  - Mix of statuses (e.g., pending, completed).
- **storage.objects**:
  - Sample CV PDF payloads to match the existing applications.
