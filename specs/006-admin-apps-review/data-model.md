# Data Model: Admin Users and Applications Review

## Core Entities
This feature primarily reads from the existing database schema established in Phase 1-5, bringing them together via joins for the Admin Dashboard.

### Profiles
- **id**: UUID, Primary Key
- **full_name**: String
- **email**: String
- **role**: String (user or admin)
- **created_at**: Timestamp

### Jobs
- **id**: UUID, Primary Key
- **title**: String
- **company**: String

### Applications
- **id**: UUID, Primary Key
- **user_id**: UUID (Foreign Key to profiles.id)
- **job_id**: UUID (Foreign Key to jobs.id)
- **cv_file_url**: String (Storage URL identifier)
- **submitted_at**: Timestamp
- **ai_status**: String Enum (pending, processing, completed, failed)

### Analysis Results (Not implemented deeply yet, but placeholders mapped)
- **application_id**: UUID (Foreign Key to applications.id)
- **match_score**: Number
- **predicted_level**: String
- **strengths**: String
- **weaknesses**: String
- **ranking_score**: Number

## Relationships
- **Profile 1:* Applications**: Candidate has many applications.
- **Job 1:* Applications**: Job has many submissions.
- **Application 1:1 Analysis Result**: Each application receives a distinct AI evaluation.
