# CVision Security Architecture & Authentication Deep Dive

This document provides an exhaustive, highly technical breakdown of the security measures, policies, and architectural decisions implemented in the **CVision** project. It details the vulnerabilities we addressed, the exact technical solutions we applied, and traces these implementations down to the specific source code files.

---

## 1. Session Isolation (Multi-Portal Auth Architecture)

One of the most critical security vulnerabilities in dual-portal systems (having both a "Client Portal" and an "Admin Dashboard" on the identical domain/localhost) is authentication session bleeding. 

### The Threat:
Without isolation, both portals share the exact same Local Storage key for JWTs. If a standard applicant logs into their account, navigating to `/admin-dashboard.html` would attempt to use their standard session. If the backend route guarding failed, they would gain admin privileges. Conversely, if an admin logged out, they would inadvertently log out the applicant on a shared browser.

### The Technical Implementation:
We completely separated the Auth instances by instantiating two completely independent Supabase clients with distinct storage caching mechanics.

- **Relevant Files:** 
  - `src/src/lib/supabaseClient.js`
  - `src/src/auth/session.js`

**How it works:**
Inside `supabaseClient.js`, instead of exporting a single client, we utilized the `auth.storageKey` configuration parameter:

1. **Client Client (`supabase`):** 
   Created for standard applicants. 
   `storageKey: 'cvision.auth.client.session'`
2. **Admin Client (`supabaseAdminPortal`):** 
   Created strictly for the administrative team.
   `storageKey: 'cvision.auth.admin.session'`

Because these clients write to and read from completely different Local Storage keys, the JWTs are logically separated. A standard user's token will never be evaluated by the Admin portal's logic, stopping session escalation at the root.

---

## 2. Aggressive Programmatic Route Guarding

Relying on hiding UI elements (like removing an "Admin Panel" button for normal users) is known as "Security by Obscurity" and is fundamentally flawed. If a user manually types `/admin-dashboard.html` into the URL bar, they could bypass the UI.

### Client-Side Route Guards
- **Relevant File:** `src/src/ui/components/guard.js`
- **Mechanism:** This file exports `requireAuth()` and `requireGuest()`. It uses `supabase.auth.getSession()` to verify the token natively.
- **Action:** If an unauthenticated user visits `/applications.html`, the script interrupts the DOM rendering immediately and forces a `window.location.replace('/login.html')`. This prevents the flashing of secure data before the redirect.

### Admin-Side Route Guards (Role-Based Access Control)
- **Relevant File:** `src/src/auth/admin-authGuard.js`
- **Mechanism:** It doesn't just check if a token exists; it verifies cryptographic authorization.
1. It requests the session via the isolated `supabaseAdminPortal`.
2. It makes an active database call to the `users` table, filtering by the authenticated user's ID.
3. It validates whether the `role` column strictly equals `"ADMIN"`.
- **Action:** If the user is missing, the session is invalid, or the role is merely `"USER"`, it instantly destroys the Admin session cache and kicks the user to `/admin-login.html`.

---

## 3. Row Level Security (RLS) - Database Deep Protection

The frontend is untrusted territory. Because Supabase exposes the PostgreSQL database directly via a REST API, any user can open the Network Tab, copy the Anon Key, and write custom `fetch` requests to alter the database. RLS is our ultimate backend shield.

### Configurations Applied (Configured via Supabase Dashboard / SQL Migrations):

- **Jobs Table (`jobs`):**
  - *Read (SELECT):* Granted to `PUBLIC`. We want anonymous traffic to see job listings to drive conversions.
  - *Write (INSERT/UPDATE/DELETE):* Restricted via policy. Only users whose `role = 'ADMIN'` in the users table can manipulate job postings.

- **Applications Table (`applications`):**
  - *Insertion:* Applicants can insert rows. The policy strictly enforces that `auth.uid() = applicant_id`, meaning they cannot submit an application on behalf of someone else.
  - *Reading:* An applicant can only `SELECT` rows where `auth.uid() = applicant_id`. They are cryptographically blinded from seeing other people's applications.
  - *Admin Access:* Admins bypass the user ID check and can read and update the `status` of all applications.

- **Users Table (`users`):**
  - *Tamper Protection:* A user cannot send a `PATCH` request to change their own role to `'ADMIN'`. The policies explicitly restrict updates to the `role` column, reserving that privilege for the Supabase Service Role (backend operations).

---

## 4. The "CV Vault" & PII File Storage Security

Resumes (CVs) contain Highly Sensitive Personally Identifiable Information (PII) like phone numbers, addresses, and employment histories. 

### The Technical Implementation:
- **Relevant File:** `src/src/lib/application.js`
- **Supabase Configuration:** The storage bucket named `cv-vault` is set to **Private**, rejecting all public HTTP requests.

**Upload Protection:**
When a user applies (handled in `application.js`), the `supabase.storage.from('cv-vault').upload(...)` method is triggered. The bucket policies ensure:
1. Only authenticated sessions can upload.
2. File size limits are enforced (preventing Denial of Service via massive file uploads).
3. MIME types are restricted to `.pdf`, `.doc`, and `.docx` (preventing executable malware uploads like `.sh` or `.exe`).

**Download Protection (Signed URLs):**
Because the bucket is private, there is no permanent URL for any CV.
When an Admin reviews an application, `application.js` requests a **Signed URL** (`createSignedUrl`). Supabase generates a cryptographic, time-limited token attached to the URL (e.g., valid for 60 seconds). Once 60 seconds pass, the link is mathematically destroyed, meaning leaked links are useless.

---

## 5. Defense Against Cross-Site Scripting (XSS)

XSS occurs when a malicious user inputs javascript into a text field (e.g., writing `<script>stealToken()</script>` as their "Name"), and the Admin Dashboard renders it as raw HTML, executing the virus in the admin's browser.

### The Technical Implementation:
- **Relevant Files:** 
  - `src/src/admin/dashboard.js`
  - `src/src/ui/components/job-card.js`
  - `src/src/ui/pages/job-details.js`

**Mechanism:** 
Throughout our vanilla JavaScript DOM manipulation, we specifically banned the usage of `.innerHTML` when mapping user-generated data. 
- *Bad Practice:* `element.innerHTML = applicant.name;`
- *CVision Approach:* `element.textContent = applicant.name;`

By mapping all database responses using `.textContent` and standard `document.createElement()`, the browser forces the DOM to treat the payload as literal, harmless text. If a hacker submits a script tag as a Cover Letter, it will literally render on the admin screen as text reading `<script>...`, completely neutralizing the attack vector.

---

## 6. Token Lifecycle & Identity Verification

We enforce strict validation over who is interacting with the system.

- **Relevant File:** `src/src/auth/auth-service.js`
- **JWT Refresh Automation:** The system relies on JSON Web Tokens. Access tokens are kept short-lived for security. `auth-service.js` listens to `onAuthStateChange()` events via Supabase. When a token is about to expire, Supabase silently exchanges the `refresh_token` for a new Access token, maximizing security without interrupting the user's session.
- **Spam & Bot Prevention:** Accounts cannot be brute-forced into active states. Supabase is configured to enforce Email Verification. The user's identity is effectively quarantined until they authenticate ownership of the provided email address via a secure magic link, preventing database flooding by automated scripts.

---

## Final Summary
The security architecture of **CVision** uses a defense-in-depth model. If a malicious actor bypasses front-end UI hurdles, they are stopped by **Route Guards**. If they bypass route guards using direct API requests, they are halted by isolated **Local Storage Keys**. If they reverse-engineer the API, they are entirely blocked by **Supabase RLS Policies** and **Private Storage Buckets**, making unauthorized manipulation mathematically impossible.
