# Data Model: Audit Logging and Security Hardening

## Entity Overview

### \`audit_logs\` (New Table)

| Field | Type | Modifiers | Description |
|-------|------|-----------|-------------|
| `id` | uuid | PK, default: uuid_generate_v4() | Unique identifier |
| `actor_id` | uuid | FK to `auth.users(id)`, nullable | The user performing the action (null if unauthenticated/failed login) |
| `actor_role` | string | not null | Admin / User / Anonymous |
| `action_type` | string | not null | The event: e.g., 'SIGNUP', 'LOGIN_SUCCESS', 'LOGIN_FAILURE', 'JOB_CREATED', 'JOB_UPDATED', 'JOB_DELETED', 'APPLICATION_SUBMITTED', 'UNAUTHORIZED_ACCESS_ATTEMPT', 'AI_ANALYSIS_VIEWED' |
| `target_resource` | string | nullable | e.g. 'jobs', 'applications', 'auth' |
| `target_id` | uuid | nullable | The ID of the modified or accessed resource |
| `timestamp` | timestampz | default: now() | When the event happened |
| `metadata` | jsonb | nullable | Extra contextual data (e.g. IP address, errors, specific changes) |

## Row Level Security (RLS) Rules Updates

### \`jobs\`
- **Admin**: Full access (CREATE, READ, UPDATE, DELETE).
- **Candidate/Anonymous**: Read-only access `SELECT` (perhaps filtered to only `status = 'published'`, if applicable).

### \`applications\`
- **Admin**: Full access (CREATE, READ, UPDATE, DELETE).
- **Candidate**: `SELECT` and `INSERT` solely where `user_id = auth.uid()`. Can never view other candidates' rows.

### \`audit_logs\`
- **All Actors**: No `UPDATE` or `DELETE` allowed via client API.
- **Backend Triggers / Service Role**: Can `INSERT`.
- **Admin**: `SELECT` allowed for backend dashboard queries (via specific endpoints or SQL access in Supabase Studio).

## State Transitions
- **Audit Logs** only have one state: `appended`. They cannot transition or change.
