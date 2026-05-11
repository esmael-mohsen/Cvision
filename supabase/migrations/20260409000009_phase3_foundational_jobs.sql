-- Phase 3 foundational schema updates for job browsing.
-- T011: Align jobs table with browsing requirements.
-- T012: Create job_applications table for native apply flow.

alter table if exists public.jobs
  add column if not exists is_remote boolean;

update public.jobs
set is_remote = false
where is_remote is null;

alter table if exists public.jobs
  alter column is_remote set default false,
  alter column is_remote set not null;

alter table if exists public.jobs
  add column if not exists status text;

update public.jobs
set location = coalesce(nullif(trim(location), ''), 'Remote');

update public.jobs
set job_type = case
  when job_type is null or trim(job_type) = '' then 'FULL_TIME'
  when upper(replace(job_type, '-', '_')) in ('FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP') then upper(replace(job_type, '-', '_'))
  when lower(trim(job_type)) = 'full time' then 'FULL_TIME'
  when lower(trim(job_type)) = 'part time' then 'PART_TIME'
  else upper(trim(job_type))
end;

update public.jobs
set status = case
  when status is null or trim(status) = '' then 'OPEN'
  else upper(trim(status))
end;

update public.jobs
set status = 'OPEN'
where status not in ('DRAFT', 'OPEN', 'CLOSED');

update public.jobs
set job_type = 'FULL_TIME'
where job_type not in ('FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP');

alter table if exists public.jobs
  alter column location set not null,
  alter column job_type set not null,
  alter column status set default 'OPEN',
  alter column status set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'jobs_status_check'
  ) then
    alter table public.jobs
      add constraint jobs_status_check
      check (status in ('DRAFT', 'OPEN', 'CLOSED'));
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'jobs_job_type_check'
  ) then
    alter table public.jobs
      add constraint jobs_job_type_check
      check (job_type in ('FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP'));
  end if;
end
$$;

create index if not exists idx_jobs_title_lower on public.jobs (lower(title));
create index if not exists idx_jobs_company_lower on public.jobs (lower(company));
create index if not exists idx_jobs_status on public.jobs (status);
create index if not exists idx_jobs_is_remote on public.jobs (is_remote);

create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'APPLIED' check (status in ('APPLIED', 'REVIEWING', 'REJECTED', 'ACCEPTED')),
  applied_at timestamptz not null default timezone('utc', now())
);

create unique index if not exists idx_job_applications_user_job_unique
  on public.job_applications (user_id, job_id);

create index if not exists idx_job_applications_job_id on public.job_applications (job_id);
create index if not exists idx_job_applications_user_id on public.job_applications (user_id);
create index if not exists idx_job_applications_status on public.job_applications (status);
