# Quickstart: Audit Logging and Security Hardening

This guide covers testing the security and audit logging features.

## Testing Setup

```bash
# 1. Pull the newest migrations
supabase db pull

# 2. Start the local supabase environment (which runs triggers/RLS)
supabase start

# 3. Start the Vite dev server
npm run dev
```

## Testing Audit Traceability

### Signup and Login (FR-001, FR-002, FR-010)
1. Navigate to `/login.html` and sign up or log in.
2. In Supabase Studio > `Table Editor` > `audit_logs`, check that a row was appended with `action_type = 'LOGIN_SUCCESS'` or `'SIGNUP'`.
3. Enter wrong credentials. Check `audit_logs` for `action_type = 'LOGIN_FAILURE'`.

### Job Changes (FR-003)
1. Log in as an Admin. Create, edit, or delete a job in the dashboard.
2. Check `audit_logs` for `action_type IN ('JOB_CREATED', 'JOB_UPDATED', 'JOB_DELETED')`.

### Application Submissions (FR-004)
1. Log in as a Candidate. Submit a CV to a job.
2. Check `audit_logs` for `action_type = 'APPLICATION_SUBMITTED'` and the `target_id` matches the application or job.

### Viewing AI Analysis (FR-005)
1. Log in as an Admin. Click an application to view the mock AI analysis results.
2. Check `audit_logs` for `action_type = 'AI_ANALYSIS_VIEWED'`.

## Testing Route & Data Isolation

### Unauthorized Access (FR-006, FR-007)
1. Open an incognito window without logging in. Try to access `/admin/dashboard.html` or `/candidate/profile.html`. The route guard MUST redirect you to `/login.html`.
2. Log in as a Candidate. Try to access `/admin/dashboard.html`. The route guard MUST deny access.

### Data Privacy (FR-008)
1. As a Candidate, attempt to open the browser console and run a direct Supabase client query:
   ```javascript
   const { data } = await supabase.from('applications').select('*');
   console.log(data);
   ```
2. The RLS rules MUST enforce that you only receive your own applications in the `data` array, despite querying the whole table.

## SC-003 Strict Server-Side Benchmark (Audit Overhead)

Use the database-native benchmark RPC to measure audit overhead inside PostgreSQL only (excluding browser/network round-trip latency).

### Option A: Run from terminal script (recommended)

```bash
node scripts/sc003-server-benchmark.mjs --iterations=50 --warmup=5 --target=50
```

Expected evidence output fields:
- `avg_ms` = average per-call overhead in milliseconds
- `p95_ms` = 95th percentile per-call overhead in milliseconds
- `within_target` = `true` only when both `avg_ms` and `p95_ms` are <= `target_ms`

### Option B: Run directly in Supabase SQL editor

```sql
select *
from public.benchmark_append_audit_log(
   p_iterations => 50,
   p_warmup => 5,
   p_target_ms => 50
);
```

For SC-003 acceptance, capture and store the result row showing `within_target = true`.
