-- T001: Provision resumes bucket in Supabase Storage with 5MB restrict
update storage.buckets
set file_size_limit = 5242880
where id = 'resumes';

-- Ensure bucket exists (if not created earlier)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
select 'resumes', 'resumes', false, 5242880, array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
where not exists (select 1 from storage.buckets where id = 'resumes');

-- T002: Execute table migrations for applications table referencing auth.users(id) and jobs(id)
-- Alter table to add unique constraint
alter table public.applications
  drop constraint if exists applications_user_id_job_id_key,
  add constraint applications_user_id_job_id_key unique (user_id, job_id);

-- Alter table to reference auth.users(id) instead of profiles if needed. 
-- Wait, auth schema is not public. Usually it is a good practice to reference auth.users.
alter table public.applications
  drop constraint if exists applications_user_id_fkey,
  add constraint applications_user_id_fkey foreign key (user_id) references auth.users (id) on delete cascade;

-- T003: Execute RLS policy migrations for applications table
-- (already done in 20260408000006_rls_policies.sql, but we can ensure they are correct)
-- UPDATE: Users can NOT update applications - already enforced (no user update policy)

-- Storage RLS adjustments for 5MB limit
drop policy if exists "Users can upload own resumes" on storage.objects;
create policy "Users can upload own resumes"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'resumes'
  and (storage.foldername(name))[1] = auth.uid()::text
  and lower(storage.extension(name)) in ('pdf', 'docx')
  and coalesce((metadata->>'size')::bigint, 0) <= 5242880
);

drop policy if exists "Users can update own resumes" on storage.objects;
create policy "Users can update own resumes"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'resumes'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'resumes'
  and (storage.foldername(name))[1] = auth.uid()::text
  and lower(storage.extension(name)) in ('pdf', 'docx')
  and coalesce((metadata->>'size')::bigint, 0) <= 5242880
);

