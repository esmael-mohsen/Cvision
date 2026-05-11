# Contracts: Application Upload & Verification

## 1. Supabase Application Create Call

**Service**: Database
**Table**: \pplications\
**Operation**: \insert\

### Payload
`json
{
  "job_id": "uuid - the target job",
  "user_id": "uuid - the active authenticated user",
  "cv_file_url": "string - path in resumes storage bucket",
  "ai_status": "pending"
}
`

### Constraints Validated Server-Side
- \user_id\ cannot submit an identical \job_id\ twice.
- \cv_file_url\ must be a non-null string.

## 2. Supabase Storage Call

**Service**: Storage
**Bucket**: \esumes\
**Operation**: \upload\

### Endpoint Config
- Content-Type: inferred from uploaded file
- File payload: <Binary stream>
- Size Limit Validation: < 5MB Enforced client side before upload execution

### Response Handling
- Success retrieves path mapping strings.
- Errors abort application creation in the database to prevent orphaned references.
