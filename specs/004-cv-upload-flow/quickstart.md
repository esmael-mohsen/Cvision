# Quickstart Guide: CV Upload and Application Submission

This quickstart guides developers on testing the CV upload architecture without relying on external real AI functionality.

## Prerequisites
- A running Supabase instance (local or hosted).
- An authenticated User account.
- At least one active Job post in the \jobs\ database.

## 1. Setup Supabase Storage

If the \esumes\ bucket doesn't exist, create it manually in the Supabase Dashboard:

1. Navigate to **Storage** -> **Create a New Bucket**.
2. Name the bucket \esumes\.
3. Set Public to **Off**.
4. Allow file-size uploads up to 5MB.
5. Allowed MIME types:
   - \pplication/pdf\
   - \pplication/msword\
   - \pplication/vnd.openxmlformats-officedocument.wordprocessingml.document\

## 2. Table and RLS Setup

Ensure the database schema has the \pplications\ table with a unique constraint on \(user_id, job_id)\.

Add RLS Rules via Supabase SQL Editor:
\\\sql
-- Enable RLS
alter table "applications" enable row level security;

-- Policy allowing users to view their own app
create policy "Users can view own apps"
on applications for select using ( auth.uid() = user_id );

-- Policy allowing users to insert an app
create policy "Users can insert own apps"
on applications for insert with check ( auth.uid() = user_id );
\\\

## 3. Run and Validate
1. Start the frontend utilizing \
pm run dev\ and browse to \/job-details.html?id=[your-job-id]\
2. Form test an upload: Select file -> Validate \ile_size < 5MB\ locally.
3. Observe \.querySelector('#job-apply-text').textContent\ turns into 'Applying...'.
4. Confirm successful upload and database row via Supabase Studio UI.
