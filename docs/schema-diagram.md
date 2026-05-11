# CVision Database Schema Diagram

This document defines the Phase 2 relational map for the MVP core entities.

## ER Diagram

```mermaid
erDiagram
    profiles {
        uuid id PK
        text full_name
        text email
        text role
        timestamptz created_at
    }

    jobs {
        uuid id PK
        text title
        text company
        text description
        jsonb requirements
        jsonb skills
        text location
        text job_type
        text salary_range
        timestamptz deadline
        uuid created_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    applications {
        uuid id PK
        uuid user_id FK
        uuid job_id FK
        text cv_file_url
        text extracted_text
        text ai_status
        timestamptz submitted_at
    }

    analysis_results {
        uuid id PK
        uuid application_id FK
        int match_score
        text predicted_level
        text[] strengths
        text[] weaknesses
        numeric ranking_score
        timestamptz processed_at
        jsonb raw_response
    }

    audit_logs {
        uuid id PK
        uuid actor_id FK
        text action
        text target_type
        uuid target_id
        jsonb details
        timestamptz created_at
    }

    profiles ||--o{ jobs : creates
    profiles ||--o{ applications : submits
    jobs ||--o{ applications : receives
    applications ||--|| analysis_results : has
    profiles ||--o{ audit_logs : performs
```

## Storage Mapping

- Bucket: `resumes`
- Path pattern: `{user_id}/{application_id}_{filename}`
- Allowed upload types: `.pdf`, `.docx`
- Max upload size: `10MB`

## Schema Validation Checklist

- `profiles.role` supports only `user` and `admin`.
- `applications.ai_status` supports only `pending`, `processing`, `completed`, `failed`.
- `analysis_results.application_id` is unique to enforce one result per application.
- Foreign keys align with application flow:
  - `jobs.created_by -> profiles.id`
  - `applications.user_id -> profiles.id`
  - `applications.job_id -> jobs.id`
  - `analysis_results.application_id -> applications.id`
  - `audit_logs.actor_id -> profiles.id`
