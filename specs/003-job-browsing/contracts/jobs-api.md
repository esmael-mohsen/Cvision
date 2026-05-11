# Contracts: Job API (Supabase PostgREST)

## 1. Fetch Job Listings (Feed)
**Endpoint**: `GET /rest/v1/jobs`
**Action**: Read a paginated list of active jobs.
**Querystring Params**:
- `select`: `id, title, company, location, job_type, is_remote, created_at`
- `status`: `eq.OPEN`
- `limit`: `10`
- `offset`: `{page * 10}`
- `order`: `created_at.desc`
**Response**:
Array of job objects.
```json
[
  {
    "id": "uuid",
    "title": "Frontend Developer",
    "company": "Acme Corp",
    "location": "Cairo",
    "job_type": "FULL_TIME",
    "is_remote": true,
    "created_at": "2026-04-09T00:00:00Z"
  }
]
```

## 2. Search & Filter Jobs
**Endpoint**: `GET /rest/v1/jobs`
**Querystring Params**:
- `title` or `company`: `ilike.*{keyword}*`
- `is_remote`: `eq.{boolean}` (facet filter)
- `job_type`: `eq.{string}` (facet filter)
- `location`: `ilike.*{string}*` (facet filter)

## 3. Fetch Single Job Details
**Endpoint**: `GET /rest/v1/jobs`
**Querystring Params**:
- `id`: `eq.{uuid}`
**Response**:
Object containing the full job details.
```json
{
  "id": "uuid",
  "title": "...",
  "company": "...",
  "description": "Full HTML/Markdown description...",
  "location": "...",
  "job_type": "...",
  "is_remote": true,
  "created_at": "..."
}
```

## 4. Apply for a Job (Native Application)
**Endpoint**: `POST /rest/v1/job_applications`
**Action**: Create a new application record connecting the authenticated user to the job.
**Headers**:
- `Authorization: Bearer {user_token}`
- `Content-Type: application/json`
**Payload**:
```json
{
  "job_id": "uuid",
  "user_id": "uuid",
  "status": "APPLIED"
}
```
**Response**:
- `201 Created`
