create table if not exists public.analysis_results (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.applications (id) on delete cascade,
  match_score integer check (match_score >= 0 and match_score <= 100),
  predicted_level text,
  strengths text[] not null default '{}',
  weaknesses text[] not null default '{}',
  ranking_score numeric,
  processed_at timestamptz not null default timezone('utc', now()),
  raw_response jsonb not null default '{}'::jsonb
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_analysis_results_application_id on public.analysis_results (application_id);
create index if not exists idx_audit_logs_actor_id on public.audit_logs (actor_id);
create index if not exists idx_audit_logs_action on public.audit_logs (action);
create index if not exists idx_audit_logs_created_at on public.audit_logs (created_at);
