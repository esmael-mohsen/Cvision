create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  job_id uuid not null references public.jobs (id) on delete cascade,
  cv_file_url text not null,
  extracted_text text,
  ai_status text not null default 'pending' check (ai_status in ('pending', 'processing', 'completed', 'failed')),
  submitted_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_applications_user_id on public.applications (user_id);
create index if not exists idx_applications_job_id on public.applications (job_id);
create index if not exists idx_applications_ai_status on public.applications (ai_status);
