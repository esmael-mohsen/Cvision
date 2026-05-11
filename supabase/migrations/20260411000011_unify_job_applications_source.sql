-- Canonicalize public.job_applications as the single source of truth.
-- Adds required columns, normalizes statuses, backfills legacy rows,
-- and enforces RLS parity with the legacy applications table.

create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'APPLIED' check (status in ('APPLIED', 'PENDING', 'ACCEPTED', 'REJECTED')),
  applied_at timestamptz not null default timezone('utc', now()),
  cv_file_url text,
  cover_letter text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.job_applications
  add column if not exists cv_file_url text,
  add column if not exists cover_letter text,
  add column if not exists created_at timestamptz,
  add column if not exists updated_at timestamptz;

update public.job_applications
set created_at = coalesce(created_at, applied_at, timezone('utc', now()))
where created_at is null;

update public.job_applications
set updated_at = coalesce(updated_at, created_at, applied_at, timezone('utc', now()))
where updated_at is null;

update public.job_applications
set status = case
  when status is null or btrim(status) = '' then 'APPLIED'
  when upper(btrim(status)) = 'REVIEWING' then 'PENDING'
  when upper(btrim(status)) in ('APPLIED', 'PENDING', 'ACCEPTED', 'REJECTED') then upper(btrim(status))
  else 'PENDING'
end;

alter table public.job_applications
  alter column status set default 'APPLIED',
  alter column created_at set default timezone('utc', now()),
  alter column created_at set not null,
  alter column updated_at set default timezone('utc', now()),
  alter column updated_at set not null;

do $$
declare
  existing_status_constraint text;
begin
  select con.conname
  into existing_status_constraint
  from pg_constraint con
  join pg_class rel on rel.oid = con.conrelid
  join pg_namespace nsp on nsp.oid = rel.relnamespace
  where nsp.nspname = 'public'
    and rel.relname = 'job_applications'
    and con.contype = 'c'
    and pg_get_constraintdef(con.oid) ilike '%status%'
  order by con.conname
  limit 1;

  if existing_status_constraint is not null and existing_status_constraint <> 'job_applications_status_check' then
    execute format('alter table public.job_applications drop constraint if exists %I', existing_status_constraint);
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'job_applications_status_check'
  ) then
    alter table public.job_applications
      add constraint job_applications_status_check
      check (status in ('APPLIED', 'PENDING', 'ACCEPTED', 'REJECTED'));
  end if;
end
$$;

create unique index if not exists idx_job_applications_user_job_unique
  on public.job_applications (user_id, job_id);

create index if not exists idx_job_applications_job_id
  on public.job_applications (job_id);

create index if not exists idx_job_applications_user_id
  on public.job_applications (user_id);

create index if not exists idx_job_applications_status
  on public.job_applications (status);

create index if not exists idx_job_applications_applied_at
  on public.job_applications (applied_at desc);

insert into public.job_applications (
  job_id,
  user_id,
  status,
  applied_at,
  cv_file_url,
  cover_letter,
  created_at,
  updated_at
)
select
  a.job_id,
  a.user_id,
  'APPLIED',
  coalesce(a.submitted_at, timezone('utc', now())),
  a.cv_file_url,
  null::text,
  coalesce(a.submitted_at, timezone('utc', now())),
  timezone('utc', now())
from public.applications a
join public.jobs j
  on j.id = a.job_id
join auth.users u
  on u.id = a.user_id
on conflict (user_id, job_id) do update
set
  cv_file_url = case
    when public.job_applications.cv_file_url is null or btrim(public.job_applications.cv_file_url) = '' then excluded.cv_file_url
    else public.job_applications.cv_file_url
  end,
  created_at = coalesce(public.job_applications.created_at, excluded.created_at),
  updated_at = timezone('utc', now());

alter table public.job_applications enable row level security;

drop policy if exists "job_applications_select_own" on public.job_applications;
create policy "job_applications_select_own"
on public.job_applications
for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "job_applications_select_admin" on public.job_applications;
create policy "job_applications_select_admin"
on public.job_applications
for select
to authenticated
using (public.is_admin_user());

drop policy if exists "job_applications_insert_own" on public.job_applications;
create policy "job_applications_insert_own"
on public.job_applications
for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "job_applications_update_admin" on public.job_applications;
create policy "job_applications_update_admin"
on public.job_applications
for update
to authenticated
using (public.is_admin_user())
with check (public.is_admin_user());
