-- Phase 8 extension: strict server-side benchmark path for SC-003 evidence.
-- Measures append_audit_log overhead inside PostgreSQL using clock_timestamp().

create or replace function public.benchmark_append_audit_log(
  p_iterations integer default 50,
  p_warmup integer default 5,
  p_target_ms numeric default 50
)
returns table (
  benchmark_run_id uuid,
  measured_at timestamptz,
  sample_count integer,
  warmup_count integer,
  target_ms numeric,
  min_ms numeric,
  avg_ms numeric,
  p95_ms numeric,
  max_ms numeric,
  within_target boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_iterations integer := greatest(1, least(coalesce(p_iterations, 50), 500));
  v_warmup integer := greatest(0, least(coalesce(p_warmup, 5), 100));
  v_target_ms numeric := greatest(1, coalesce(p_target_ms, 50));
  v_run_id uuid := gen_random_uuid();
  v_measured_at timestamptz := timezone('utc', now());
  v_samples numeric[] := '{}'::numeric[];
  v_started_at timestamptz;
  v_elapsed_ms numeric;
  i integer;
begin
  -- Warmup samples are excluded from statistics to reduce first-call noise.
  for i in 1..v_warmup loop
    perform public.append_audit_log(
      p_action => 'SC003_BENCHMARK_WARMUP',
      p_target_type => 'audit_benchmark',
      p_target_id => null,
      p_details => jsonb_build_object(
        'benchmark_run_id', v_run_id,
        'sample_index', i,
        'warmup', true
      ),
      p_actor_id => null,
      p_actor_role => 'system'
    );
  end loop;

  for i in 1..v_iterations loop
    v_started_at := clock_timestamp();

    perform public.append_audit_log(
      p_action => 'SC003_BENCHMARK_SAMPLE',
      p_target_type => 'audit_benchmark',
      p_target_id => null,
      p_details => jsonb_build_object(
        'benchmark_run_id', v_run_id,
        'sample_index', i,
        'warmup', false
      ),
      p_actor_id => null,
      p_actor_role => 'system'
    );

    v_elapsed_ms := round((extract(epoch from (clock_timestamp() - v_started_at))::numeric * 1000), 3);
    v_samples := array_append(v_samples, v_elapsed_ms);
  end loop;

  return query
  with stats as (
    select
      min(v) as min_ms,
      avg(v) as avg_ms,
      percentile_cont(0.95) within group (order by v) as p95_ms,
      max(v) as max_ms
    from unnest(v_samples) as t(v)
  )
  select
    v_run_id,
    v_measured_at,
    v_iterations,
    v_warmup,
    v_target_ms,
    round(stats.min_ms, 3),
    round(stats.avg_ms, 3),
    round(stats.p95_ms, 3),
    round(stats.max_ms, 3),
    (stats.avg_ms <= v_target_ms and stats.p95_ms <= v_target_ms) as within_target
  from stats;
end;
$$;

revoke all on function public.benchmark_append_audit_log(integer, integer, numeric) from public;
grant execute on function public.benchmark_append_audit_log(integer, integer, numeric)
  to authenticated, service_role;
