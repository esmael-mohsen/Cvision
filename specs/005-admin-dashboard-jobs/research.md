# Research: Admin Dashboard and Jobs Management

## 1. Decision: Application Isolation and "Soft-Delete" (Archive) Approach 
**Rationale**: The specification mandates preservation of historical candidate applications, preventing accidental destructive cascades when a job title is closed or removed.
**Resolution**: We will add a boolean flag `is_active BOOLEAN NOT NULL DEFAULT true` to the `jobs` table instead of relying on standard SQL `DELETE`. When an admin "deletes" a job, the UI executes an `UPDATE jobs SET is_active = false` instead of `delete()`. The public-facing APIs must then filter `WHERE is_active = true`.

## 2. Decision: Aggregation Metrics Performance
**Rationale**: At 10,000+ candidate applications, standard heavy `count(*)` transactions inside the database can begin causing sub-optimal Dashboard query times.
**Resolution**: Given Supabase is essentially Postgres, executing `count({ count: 'exact', head: true })` inside Supabase JS queries is cheap enough below 50,000 rows. No materialized views or triggers are required in the MVP.

## 3. Decision: Layout & Components
**Rationale**: Need to support Job listings, Forms embedded in Modals (or dedicated pages), and Metric cards quickly.
**Resolution**: Vanilla JS with Tailwind classes (mirrored to match the earlier User Apply components). The dashboard entry string will be `admin-dashboard.html`. The Job creation logic will operate via `admin-jobs.html`.