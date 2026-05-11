# Data Model: Admin Dashboard and Jobs Management

## 1. Entities

### 1.1 `jobs` (Existing Table Modification)
The `jobs` table requires a structural update to support the "Soft-Delete (Archive)" pattern required by the Admin dashboard, ensuring that past applications connected to a job are not deleted when a job listing is taken offline.

**Added Fields:**
- `is_active` (`BOOLEAN`, Default: `true`) - Indicates whether the job is visible to public applicants. Admin dashboard can see `false` records.
- `created_at` (`TIMESTAMPTZ`, Default: `now()`) - Pre-existing, but emphasized for Admin sorting.

**Business Rules:**
- **Soft Delete:** When a job is deleted from the Admin UI, the system MUST execute an `UPDATE` setting `is_active = false` rather than a SQL `DELETE`.
- **Public Query Constraint:** All public-facing queries (e.g., job browsing) MUST include a filter `is_active = true`.

### 1.2 `applications` (Read-Only Context)
The Admin Dashboard interacts with this table purely for metric aggregation and viewing.

**Fields (Contextual):**
- `id` (`UUID`)
- `job_id` (`UUID`, Foreign Key to `jobs(id)`)
- `applicant_name` (`TEXT`)
- `applicant_email` (`TEXT`)
- `cv_url` (`TEXT`)
- `status` (`TEXT`, e.g., 'pending', 'reviewed' - Future-proofing, optional MVP)

**Business Rules:**
- **Integrity:** Applications linked to a job WHERE `is_active = false` remain completely intact and searchable within the Admin interface.

## 2. API/Data Access Contracts (Supabase JS bindings)

### 2.1 Admin Job Metrics (Aggregation)
**Purpose:** Fetch total active jobs and total applications for the dashboard display.
**Query Pattern:**
```javascript
// Fetch total active jobs
const { count: activeJobsCount, error: jobsError } = await supabase
  .from('jobs')
  .select('*', { count: 'exact', head: true })
  .eq('is_active', true);

// Fetch total applications
const { count: totalApplicationsCount, error: appsError } = await supabase
  .from('applications')
  .select('*', { count: 'exact', head: true });
```

### 2.2 Admin Job Listing (Including Inactive)
**Purpose:** Fetch all jobs regardless of active state for the management table.
**Query Pattern:**
```javascript
const { data: adminJobs, error } = await supabase
  .from('jobs')
  .select('*')
  .order('created_at', { ascending: false });
```

### 2.3 Job Soft-Delete Action
**Purpose:** Archive a job securely.
**Query Pattern:**
```javascript
const { data, error } = await supabase
  .from('jobs')
  .update({ is_active: false })
  .eq('id', jobId);
```