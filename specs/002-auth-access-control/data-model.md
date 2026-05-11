# Phase 1: Data Model

## 1. Description
This document describes the changes and formalizations to the Data Model required for Authentication and Access Control (Phase 2), focusing specifically on user identities, roles, and profiles.

## 2. Entities & Fields

### 2.1 Profiles Table (public.profiles)
Represents an authenticated individual. Syncs with the `auth.users` Supabase auth table.

*  `id` (UUID): Primary Key, references `auth.users(id)`.
*  `created_at` (Timestampz): Defaults to `now()`.
*  `email` (Text): The primary email identity, obtained from `auth.users`.
*  `full_name` (Text): User's full name, populated during sign up, nullable.
*  `role` (Text): Discriminator for Access Control. Defaults to `user`. Possible values: `[ 'user', 'admin' ]`.
*  `is_verified` (Boolean): Derived from `auth.users.email_confirmed_at` but can be tracked or accessed easily through Auth session APIs.

### 2.2 Auth Triggers
To enforce MVP Scope securely without manual intervention:
*  **Function**: `handle_new_user()`
*  **Trigger**: `on_auth_user_created`
*  **Logic**: Automatically inserts a row into `public.profiles` matching the new user's `id` and `email`, setting the `role` to `'user'`.

## 3. Relationships

*   **1-to-1 (`auth.users` <-> `public.profiles`)**: Every Supabase auth user has exactly one profile.

## 4. State Transitions & Validation Rules

*   **Signup**: New rows created in `auth.users`. `handle_new_user()` inserts a new `public.profiles` row with the `user` role. The user is in a pending verification state until email is confirmed.
*   **Verification**: Upon clicking the verification link, Supabase sets `email_confirmed_at`, granting full session capabilities.
*   **Admin Role Assignment**: Assigned out-of-band via SQL directly or dashboard, not through a public signup endpoint, per Assumed Constraints ("Admin accounts are seeded manually").
*   **Validation**:
    *  Only authenticated users can view/modify their own profiles (`id = auth.uid()`).
    *  Admins can view/modify all profiles (`role = 'admin'`).