insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resumes',
  'resumes',
  false,
  10485760,
  array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- RLS is managed by Supabase for storage.objects in hosted projects.

drop policy if exists "Users and admins can read resumes" on storage.objects;
create policy "Users and admins can read resumes"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'resumes'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (
      select 1
      from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  )
);

drop policy if exists "Users can upload own resumes" on storage.objects;
create policy "Users can upload own resumes"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'resumes'
  and (storage.foldername(name))[1] = auth.uid()::text
  and lower(storage.extension(name)) in ('pdf', 'docx')
  and coalesce((metadata->>'size')::bigint, 0) <= 10485760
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
  and coalesce((metadata->>'size')::bigint, 0) <= 10485760
);

drop policy if exists "Users can delete own resumes" on storage.objects;
create policy "Users can delete own resumes"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'resumes'
  and (storage.foldername(name))[1] = auth.uid()::text
);
