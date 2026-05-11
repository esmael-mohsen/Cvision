-- Make Edge Function webhooks portable across Supabase projects.
--
-- Earlier migrations hard-coded a specific project-ref domain:
--   https://<project-ref>.supabase.co/functions/v1/<function>
-- That breaks when linking this repo to a different hosted project.
--
-- This migration resolves the correct host dynamically from PostgREST request headers
-- (when inserts happen via the Supabase API / supabase-js client).

create extension if not exists pg_net with schema extensions;

create or replace function public.resolve_edge_function_url(function_name text)
returns text
language plpgsql
stable
as $$
declare
  raw_host text;
  headers jsonb;
  scheme text;
  normalized_function text;
begin
  normalized_function := btrim(coalesce(function_name, ''));
  if normalized_function = '' then
    return null;
  end if;

  raw_host := nullif(current_setting('request.header.host', true), '');

  if raw_host is null then
    begin
      headers := nullif(current_setting('request.headers', true), '')::jsonb;
    exception
      when others then
        headers := null;
    end;

    raw_host := nullif(headers->>'x-forwarded-host', '');
    if raw_host is null then
      raw_host := nullif(headers->>'host', '');
    end if;
  end if;

  raw_host := btrim(regexp_replace(coalesce(raw_host, ''), '^https?://', ''));
  if raw_host = '' then
    return null;
  end if;

  -- Some proxies supply multiple hosts separated by commas.
  raw_host := btrim(split_part(raw_host, ',', 1));

  if raw_host ilike 'localhost%' or raw_host like '127.0.0.1%' then
    scheme := 'http';
  else
    scheme := 'https';
  end if;

  return scheme || '://' || raw_host || '/functions/v1/' || normalized_function;
end;
$$;

create or replace function public.invoke_handle_ai_response()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  edge_url text;
  request_body jsonb;
begin
  edge_url := public.resolve_edge_function_url('handle_ai_response');

  if edge_url is null then
    insert into public.audit_logs (actor_id, action, target_type, target_id, details)
    values (
      new.user_id,
      'AI_WEBHOOK_URL_UNRESOLVED',
      'application',
      new.id,
      jsonb_build_object(
        'reason', 'Could not resolve Edge Function base URL from request headers',
        'hint', 'Inserts via SQL editor may not include request.headers; invoke the Edge Function manually.'
      )
    );

    return new;
  end if;

  request_body := jsonb_build_object(
    'application_id', new.id,
    'job_id', new.job_id,
    'user_id', new.user_id,
    'extracted_text', new.extracted_text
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
        new.user_id,
        'AI_WEBHOOK_ENQUEUE_FAILED',
        'application',
        new.id,
        jsonb_build_object('error', sqlerrm, 'edge_url', edge_url)
      );
  end;

  return new;
end;
$$;

drop trigger if exists trg_invoke_handle_ai_response on public.applications;

create trigger trg_invoke_handle_ai_response
after insert on public.applications
for each row
execute function public.invoke_handle_ai_response();

create or replace function public.invoke_process_application()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  edge_url text;
  request_body jsonb;
  safe_actor_id uuid;
begin
  edge_url := public.resolve_edge_function_url('process_application');

  select p.id
  into safe_actor_id
  from public.profiles p
  where p.id = new.user_id
  limit 1;

  if edge_url is null then
    insert into public.audit_logs (actor_id, action, target_type, target_id, details)
    values (
      safe_actor_id,
      'AI_WEBHOOK_URL_UNRESOLVED',
      'job_application',
      new.id,
      jsonb_build_object(
        'reason', 'Could not resolve Edge Function base URL from request headers',
        'hint', 'Inserts via SQL editor may not include request.headers; invoke the Edge Function manually.'
      )
    );

    return new;
  end if;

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
        jsonb_build_object('error', sqlerrm, 'edge_url', edge_url)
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
