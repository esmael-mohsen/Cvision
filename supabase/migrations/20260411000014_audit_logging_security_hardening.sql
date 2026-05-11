-- Phase 8: Audit logging and security hardening.
-- Adds standardized audit append RPC, event triggers, and strict RLS updates.

alter table if exists public.audit_logs
  add column if not exists actor_role text not null default 'anonymous';

update public.audit_logs l
set actor_role = coalesce(p.role, 'anonymous')
from public.profiles p
where l.actor_id = p.id
  and (l.actor_role is null or btrim(l.actor_role) = '');

update public.audit_logs
set actor_role = 'anonymous'
where actor_role is null or btrim(actor_role) = '';

create index if not exists idx_audit_logs_actor_role on public.audit_logs (actor_role);

create or replace function public.append_audit_log(
  p_action text,
  p_target_type text,
  p_target_id uuid default null,
  p_details jsonb default '{}'::jsonb,
  p_actor_id uuid default auth.uid(),
  p_actor_role text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_id uuid;
  v_actor_role text;
  v_audit_id uuid;
begin
  v_actor_id := p_actor_id;

  if v_actor_id is not null and not exists (
    select 1
    from public.profiles p
    where p.id = v_actor_id
  ) then
    v_actor_id := null;
  end if;

  v_actor_role := nullif(btrim(coalesce(p_actor_role, '')), '');

  if v_actor_role is null and v_actor_id is not null then
    select p.role
    into v_actor_role
    from public.profiles p
    where p.id = v_actor_id
    limit 1;
  end if;

  if v_actor_role is null then
    v_actor_role := case when v_actor_id is null then 'anonymous' else 'user' end;
  end if;

  insert into public.audit_logs (
    actor_id,
    actor_role,
    action,
    target_type,
    target_id,
    details
  )
  values (
    v_actor_id,
    v_actor_role,
    upper(coalesce(nullif(btrim(p_action), ''), 'UNKNOWN')),
    coalesce(nullif(btrim(p_target_type), ''), 'system'),
    p_target_id,
    coalesce(p_details, '{}'::jsonb)
  )
  returning id into v_audit_id;

  return v_audit_id;
end;
$$;

grant execute on function public.append_audit_log(text, text, uuid, jsonb, uuid, text)
  to anon, authenticated, service_role;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  profile_full_name text;
begin
  profile_full_name := nullif(trim(coalesce(new.raw_user_meta_data->>'full_name', '')), '');

  if profile_full_name is null then
    profile_full_name := nullif(trim(split_part(coalesce(new.email, ''), '@', 1)), '');
  end if;

  if profile_full_name is null then
    profile_full_name := concat('user_', left(new.id::text, 8));
  end if;

  insert into public.profiles (id, full_name, email, role)
  values (new.id, profile_full_name, new.email, 'user')
  on conflict (id) do update
  set
    email = excluded.email,
    full_name = case
      when public.profiles.full_name = '' then excluded.full_name
      else public.profiles.full_name
    end;

  perform public.append_audit_log(
    p_action => 'SIGNUP',
    p_target_type => 'auth_user',
    p_target_id => new.id,
    p_details => jsonb_build_object(
      'email', new.email,
      'role', 'user'
    ),
    p_actor_id => new.id,
    p_actor_role => 'user'
  );

  return new;
end;
$$;

create or replace function public.handle_auth_sign_in_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.last_sign_in_at is distinct from old.last_sign_in_at and new.last_sign_in_at is not null then
    perform public.append_audit_log(
      p_action => 'LOGIN_SUCCESS',
      p_target_type => 'auth_user',
      p_target_id => new.id,
      p_details => jsonb_build_object(
        'email', new.email,
        'last_sign_in_at', new.last_sign_in_at
      ),
      p_actor_id => new.id
    );
  end if;

  return new;
end;
$$;

create or replace function public.handle_jobs_audit_log()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_action text;
  v_target_id uuid;
  v_details jsonb;
begin
  if tg_op = 'INSERT' then
    v_action := 'JOB_CREATED';
    v_target_id := new.id;
    v_details := jsonb_build_object(
      'title', new.title,
      'company', new.company,
      'lifecycle_state', new.lifecycle_state
    );
  elsif tg_op = 'UPDATE' then
    v_action := 'JOB_UPDATED';
    v_target_id := new.id;
    v_details := jsonb_build_object(
      'title', new.title,
      'company', new.company,
      'previous_lifecycle_state', old.lifecycle_state,
      'next_lifecycle_state', new.lifecycle_state,
      'is_active', new.is_active
    );
  else
    v_action := 'JOB_DELETED';
    v_target_id := old.id;
    v_details := jsonb_build_object(
      'title', old.title,
      'company', old.company,
      'is_active', old.is_active
    );
  end if;

  perform public.append_audit_log(
    p_action => v_action,
    p_target_type => 'job',
    p_target_id => v_target_id,
    p_details => v_details,
    p_actor_id => auth.uid()
  );

  if tg_op = 'DELETE' then
    return old;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_jobs_audit_log on public.jobs;

create trigger trg_jobs_audit_log
after insert or update or delete on public.jobs
for each row
execute function public.handle_jobs_audit_log();

create or replace function public.handle_job_applications_audit_log()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.append_audit_log(
    p_action => 'APPLICATION_SUBMITTED',
    p_target_type => 'job_application',
    p_target_id => new.id,
    p_details => jsonb_build_object(
      'job_id', new.job_id,
      'user_id', new.user_id,
      'status', new.status
    ),
    p_actor_id => new.user_id
  );

  return new;
end;
$$;

drop trigger if exists trg_job_applications_audit_log on public.job_applications;

create trigger trg_job_applications_audit_log
after insert on public.job_applications
for each row
execute function public.handle_job_applications_audit_log();

alter table public.jobs enable row level security;
alter table public.job_applications enable row level security;
alter table public.audit_logs enable row level security;
alter table if exists public.applications enable row level security;

drop policy if exists "jobs_select_authenticated" on public.jobs;
create policy "jobs_select_authenticated"
on public.jobs
for select
to authenticated
using (true);

drop policy if exists "jobs_admin_insert" on public.jobs;
create policy "jobs_admin_insert"
on public.jobs
for insert
to authenticated
with check (public.is_admin_user());

drop policy if exists "jobs_admin_update" on public.jobs;
create policy "jobs_admin_update"
on public.jobs
for update
to authenticated
using (public.is_admin_user())
with check (public.is_admin_user());

drop policy if exists "jobs_admin_delete" on public.jobs;
create policy "jobs_admin_delete"
on public.jobs
for delete
to authenticated
using (public.is_admin_user());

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

drop policy if exists "job_applications_delete_admin" on public.job_applications;
create policy "job_applications_delete_admin"
on public.job_applications
for delete
to authenticated
using (public.is_admin_user());

drop policy if exists "applications_select_own" on public.applications;
create policy "applications_select_own"
on public.applications
for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "applications_select_admin" on public.applications;
create policy "applications_select_admin"
on public.applications
for select
to authenticated
using (public.is_admin_user());

drop policy if exists "applications_insert_own" on public.applications;
create policy "applications_insert_own"
on public.applications
for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "applications_update_admin" on public.applications;
create policy "applications_update_admin"
on public.applications
for update
to authenticated
using (public.is_admin_user())
with check (public.is_admin_user());

drop policy if exists "applications_delete_admin" on public.applications;
create policy "applications_delete_admin"
on public.applications
for delete
to authenticated
using (public.is_admin_user());

drop policy if exists "audit_logs_select_admin" on public.audit_logs;
create policy "audit_logs_select_admin"
on public.audit_logs
for select
to authenticated
using (public.is_admin_user());

revoke insert, update, delete on public.audit_logs from anon, authenticated;
grant select on public.audit_logs to authenticated;
