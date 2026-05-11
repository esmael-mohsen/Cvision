# Contracts: Admin UI and Job Management Interfacing

## 1. Public-Facing Route Isolation
**Contract:** `/admin-dashboard.html` and `/admin-jobs.html`
**Implementation Details:**
- Must check `Supabase.auth.getSession()` on load.
- Must verify that `user.role === 'admin'` or the corresponding Custom Claim exists.
- Must synchronously redirect to `/jobs.html` (or Login) if verification fails.

## 2. Admin Dashboard Layout Composition
**Contract:** Navigation Layout (Admin Scope)
**Implementation Details:**
- **Navigation Menu** (Header): `[Dashboard]`, `[Jobs Manager]`, `[Applications Manager (Future)]`, `[Logout]`.
- **Primary Viewport**:
  1. `<div id="metrics-card">Total Users: {W}</div>`
  2. `<div id="metrics-card">Total Active Jobs: {X}</div>`
  3. `<div id="metrics-card">Total Applications: {Y}</div>`
  4. `<div id="metrics-card">Total Uploaded CVs: {Z}</div>`

## 3. Jobs Management Component Contract
**Contract:** Job Listing Table Component (`/admin-jobs.html`)
**Implementation Details:**
- Must pull the complete Job directory (Soft-deleted or Active).
- **Columns Required**: `ID`, `Title`, `Department`, `Location`, `Status (Active/Inactive)`.
- **Row Action Controls**:
  - `[Edit/Draft]` (Optional MVP)
  - `[Soft-Delete (Archive)]` (Triggers `UPDATE jobs SET is_active = false`).

## 4. Supabase Policy Adjustments (RLS)
**Contract:** Database Level Security
**Implementation Details:**
- **RLS on `jobs` Table:**
  - `SELECT`: Publicly accessible `WHERE is_active = true`.
  - `SELECT`: Admin accessible entirely.
  - `INSERT` / `UPDATE`: Admin accessible entirely.
  - `DELETE`: Blocked natively or entirely Admin scoped.
- **RLS on `applications` Table:**
  - `INSERT`: Publicly accessible (Candidates).
  - `SELECT` / `UPDATE`: Admin accessible entirely.