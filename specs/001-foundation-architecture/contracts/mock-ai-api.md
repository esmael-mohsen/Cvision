# Mock AI Integration Contract

Describes the payload sent from the Supabase Edge Function to the mock AI adapter and the normalized response expected by the database.

## 1. AI Analysis Request

Sent via POST /api/v1/analyze

```json
{
  "application_id": "uuid-string",
  "job": {
    "id": "uuid-string",
    "title": "Software Engineer",
    "description": "Full text description...",
    "requirements": ["React", "FastAPI"],
    "skills": ["JavaScript", "Python"]
  },
  "candidate": {
    "id": "uuid-string",
    "extracted_text": "Full parsed CV text..."
  },
  "webhook_url": "https://<project-ref>.supabase.co/functions/v1/handle_ai_response"
}
```

## 2. AI Analysis Response

Sync response (or callback payload) must keep this normalized shape:

```json
{
  "application_id": "uuid-string",
  "status": "success",
  "results": {
    "match_score": 85,
    "predicted_level": "Mid",
    "strengths": ["Strong JS background", "FastAPI experience"],
    "weaknesses": ["No formal testing mentioned"],
    "ranking_score": 8.5
  },
  "processed_at": "2026-04-08T15:00:00Z"
}
```

Error shape:

```json
{
  "application_id": "uuid-string",
  "status": "error",
  "results": null,
  "processed_at": "2026-04-08T15:00:00Z",
  "error": "human-readable message"
}
```

If status is error, applications.ai_status must be set to failed and the existing CV file remains unchanged.

## 3. Admin Retry Analysis Endpoint (FR-007)

### Endpoint

POST /api/v1/analyze/{application_id}/retry

### Authorization

- Authenticated admin only.
- Non-admin access returns 403.

### Request Body

```json
{
  "reason": "Manual retry requested after temporary provider outage",
  "requested_by": "admin-user-uuid"
}
```

### Success Response (202 Accepted)

```json
{
  "application_id": "uuid-string",
  "status": "queued",
  "message": "Retry scheduled",
  "requested_at": "2026-04-08T15:05:00Z"
}
```

### Error Responses

- 403: caller is not admin.
- 404: application does not exist.
- 409: application is already processing.

### Persistence Rules for Retry

- Keep applications.cv_file_url unchanged.
- Set applications.ai_status to processing when retry is accepted.
- Record audit_logs action RETRY_ANALYSIS with actor, target_id, and reason.
