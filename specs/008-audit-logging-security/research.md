# Research: Audit Logging and Security Hardening

## Technology Decisions

- **Decision**: Use Supabase Database Triggers for Core Entity Logging
  - **Rationale**: Since most tracked events (signups, jobs, applications) correspond directly to database writes, using PostgreSQL triggers ensures the audit log adds near-zero latency (<50ms easily met), guarantees the log is written synchronously with the business data, and eliminates the risk of application crashes leaving incomplete trails.
  - **Alternatives considered**: App-level logging via an `auditService.js`. Rejected for core entities due to the possibility of race conditions, network failures mid-action, and additional network round trips affecting performance. However, this app-level approach will still be used for *auth-level failures* (e.g. failed login) where a DB write on the jobs/apps table doesn't inherently occur.

- **Decision**: Enforce Strict Supabase Row Level Security (RLS)
  - **Rationale**: Supabase's native RLS allows applying PostgreSQL policies directly on the tables (`jobs`, `applications`, `users`). This natively prevents candidate users from querying other candidates' applications, preventing data leaks even if the frontend app is bypassed via API requests.
  - **Alternatives considered**: Relying solely on Frontend Route Guards. Rejected because frontend hiding doesn't secure the underlying REST API; RLS offers robust backend isolation.

- **Decision**: Immutable Append-Only Audit Table
  - **Rationale**: We will configure an `audit_logs` table that lacks an `UPDATE` or `DELETE` RLS policy for standard users and admins. Only the backend triggers and internal `INSERT` actions can add to it.
  - **Alternatives considered**: None. Standard compliance requires immutability.
