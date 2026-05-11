create extension if not exists pg_net with schema extensions;

create or replace function public.invoke_handle_ai_response()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  edge_url text := 'https://xbxxzskujgwlswqtmajm.supabase.co/functions/v1/handle_ai_response';
  request_body jsonb;
begin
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
        jsonb_build_object('error', sqlerrm)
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
