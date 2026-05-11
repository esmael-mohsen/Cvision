-- Phase 7: Mock AI integration and persistence on canonical job_applications source.

create extension if not exists pg_net with schema extensions;

alter table public.job_applications
  add column if not exists ai_status text,
  add column if not exists ai_analysis jsonb;

update public.job_applications
set ai_status = case
  when ai_status is null or btrim(ai_status) = '' then 'pending'
  when lower(btrim(ai_status)) in ('pending', 'processing', 'completed', 'failed') then lower(btrim(ai_status))
  else 'pending'
end;

alter table public.job_applications
  alter column ai_status set default 'pending',
  alter column ai_status set not null;

do $$
declare
  existing_ai_status_constraint text;
begin
  select con.conname
  into existing_ai_status_constraint
  from pg_constraint con
  join pg_class rel on rel.oid = con.conrelid
  join pg_namespace nsp on nsp.oid = rel.relnamespace
  where nsp.nspname = 'public'
    and rel.relname = 'job_applications'
    and con.contype = 'c'
    and pg_get_constraintdef(con.oid) ilike '%ai_status%'
  order by con.conname
  limit 1;

  if existing_ai_status_constraint is not null
     and existing_ai_status_constraint <> 'job_applications_ai_status_check' then
    execute format(
      'alter table public.job_applications drop constraint if exists %I',
      existing_ai_status_constraint
    );
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'job_applications_ai_status_check'
  ) then
    alter table public.job_applications
      add constraint job_applications_ai_status_check
      check (ai_status in ('pending', 'processing', 'completed', 'failed'));
  end if;
end
$$;

create index if not exists idx_job_applications_ai_status
  on public.job_applications (ai_status);

create index if not exists idx_job_applications_ai_analysis_gin
  on public.job_applications
  using gin (ai_analysis);

create or replace function public.invoke_process_application()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  edge_url text := 'https://xbxxzskujgwlswqtmajm.supabase.co/functions/v1/process_application';
  request_body jsonb;
  safe_actor_id uuid;
begin
  select p.id
  into safe_actor_id
  from public.profiles p
  where p.id = new.user_id
  limit 1;

  request_body := jsonb_build_object(
    'application_id', new.id,
    'job_id', new.job_id,
    'user_id', new.user_id,
    'cv_file_url', new.cv_file_url
  );

  begin
    perform net.http_post(
      url := edge_url,
      headers := jsonb_build_object('Content-Type', 'application/json'),
      body := request_body
    );
  exception
    when others then
      insert into public.audit_logs (actor_id, action, target_type, target_id, details)
      values (
        safe_actor_id,
        'AI_WEBHOOK_ENQUEUE_FAILED',
        'job_application',
        new.id,
        jsonb_build_object('error', sqlerrm)
      );
  end;

  return new;
end;
$$;

drop trigger if exists trg_invoke_process_application on public.job_applications;

create trigger trg_invoke_process_application
after insert on public.job_applications
for each row
execute function public.invoke_process_application();
