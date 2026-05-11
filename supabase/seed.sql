-- Seed data for US1 validation.
-- Idempotent inserts using stable UUIDs so this can be safely re-run.

begin;

-- Prevent webhook side effects while inserting deterministic seed applications.
do $$
begin
  if exists (
    select 1
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = 'applications'
      and t.tgname = 'trg_invoke_handle_ai_response'
      and not t.tgisinternal
  ) then
    execute 'alter table public.applications disable trigger trg_invoke_handle_ai_response';
  end if;
end
$$;

insert into auth.users (
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
values
  (
    '11111111-1111-1111-1111-111111111111',
    'authenticated',
    'authenticated',
    'admin@cvision.local',
    '$2a$10$YfR9x5v9Q5xY9J4mB4mQ1uKmwfBV4f5x9oXfLlQw2m1xXgP7QfM8C',
    timezone('utc', now()),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Admin User"}'::jsonb,
    timezone('utc', now()),
    timezone('utc', now())
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'authenticated',
    'authenticated',
    'candidate.one@cvision.local',
    '$2a$10$YfR9x5v9Q5xY9J4mB4mQ1uKmwfBV4f5x9oXfLlQw2m1xXgP7QfM8C',
    timezone('utc', now()),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Candidate One"}'::jsonb,
    timezone('utc', now()),
    timezone('utc', now())
  ),
  (
    '33333333-3333-3333-3333-333333333333',
    'authenticated',
    'authenticated',
    'candidate.two@cvision.local',
    '$2a$10$YfR9x5v9Q5xY9J4mB4mQ1uKmwfBV4f5x9oXfLlQw2m1xXgP7QfM8C',
    timezone('utc', now()),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Candidate Two"}'::jsonb,
    timezone('utc', now()),
    timezone('utc', now())
  )
on conflict (id) do update
set
  email = excluded.email,
  raw_app_meta_data = excluded.raw_app_meta_data,
  raw_user_meta_data = excluded.raw_user_meta_data,
  updated_at = timezone('utc', now());

insert into public.profiles (id, full_name, email, role, created_at)
values
  ('11111111-1111-1111-1111-111111111111', 'Admin User', 'admin@cvision.local', 'admin', timezone('utc', now())),
  ('22222222-2222-2222-2222-222222222222', 'Candidate One', 'candidate.one@cvision.local', 'user', timezone('utc', now())),
  ('33333333-3333-3333-3333-333333333333', 'Candidate Two', 'candidate.two@cvision.local', 'user', timezone('utc', now()))
on conflict (id) do update
set
  full_name = excluded.full_name,
  email = excluded.email,
  role = excluded.role;

insert into public.jobs (
  id,
  title,
  company,
  description,
  requirements,
  skills,
  location,
  job_type,
  is_remote,
  status,
  salary_range,
  deadline,
  created_by,
  created_at,
  updated_at
)
values
  (
    '44444444-4444-4444-4444-444444444441',
    'Frontend Developer',
    'CVision',
    'Build and maintain user-facing hiring workflows with strong UX quality.',
    '["2+ years JavaScript", "Version control", "REST API usage"]'::jsonb,
    '["JavaScript", "Tailwind CSS", "Supabase"]'::jsonb,
    'Remote',
    'FULL_TIME',
    true,
    'OPEN',
    '60k-80k USD',
    timezone('utc', now()) + interval '30 days',
    '11111111-1111-1111-1111-111111111111',
    timezone('utc', now()) - interval '7 days',
    timezone('utc', now()) - interval '1 day'
  ),
  (
    '44444444-4444-4444-4444-444444444442',
    'Backend Developer',
    'CVision',
    'Develop APIs and data workflows for job application processing.',
    '["SQL proficiency", "API design", "Authentication basics"]'::jsonb,
    '["PostgreSQL", "Supabase", "JavaScript"]'::jsonb,
    'Hybrid',
    'CONTRACT',
    false,
    'OPEN',
    '40 USD/hour',
    timezone('utc', now()) + interval '45 days',
    '11111111-1111-1111-1111-111111111111',
    timezone('utc', now()) - interval '6 days',
    timezone('utc', now()) - interval '1 day'
  ),
  (
    '44444444-4444-4444-4444-444444444443',
    'QA Automation Engineer',
    'CVision',
    'Own end-to-end quality validation across applicant and admin hiring workflows.',
    '["E2E test design", "Bug triage", "CI familiarity"]'::jsonb,
    '["Playwright", "JavaScript", "Quality Engineering"]'::jsonb,
    'Remote',
    'FULL_TIME',
    true,
    'OPEN',
    '70k-90k USD',
    timezone('utc', now()) + interval '40 days',
    '11111111-1111-1111-1111-111111111111',
    timezone('utc', now()) - interval '5 days',
    timezone('utc', now()) - interval '1 day'
  )
on conflict (id) do update
set
  title = excluded.title,
  company = excluded.company,
  description = excluded.description,
  requirements = excluded.requirements,
  skills = excluded.skills,
  location = excluded.location,
  job_type = excluded.job_type,
  is_remote = excluded.is_remote,
  status = excluded.status,
  salary_range = excluded.salary_range,
  deadline = excluded.deadline,
  created_by = excluded.created_by,
  updated_at = timezone('utc', now());

insert into public.applications (
  id,
  user_id,
  job_id,
  cv_file_url,
  extracted_text,
  ai_status,
  submitted_at
)
values
  (
    '55555555-5555-5555-5555-555555555551',
    '22222222-2222-2222-2222-222222222222',
    '44444444-4444-4444-4444-444444444441',
    '22222222-2222-2222-2222-222222222222/55555555-5555-5555-5555-555555555551_cv_candidate_one.pdf',
    'Frontend developer with JavaScript, Tailwind, and Supabase project experience. Built portfolio apps and collaborated with product teams.',
    'completed',
    timezone('utc', now()) - interval '3 days'
  ),
  (
    '55555555-5555-5555-5555-555555555552',
    '33333333-3333-3333-3333-333333333333',
    '44444444-4444-4444-4444-444444444442',
    '33333333-3333-3333-3333-333333333333/55555555-5555-5555-5555-555555555552_cv_candidate_two.pdf',
    'Backend-focused candidate with SQL and API development knowledge. Pending analysis for admin review workflow.',
    'pending',
    timezone('utc', now()) - interval '2 days'
  )
on conflict (id) do update
set
  user_id = excluded.user_id,
  job_id = excluded.job_id,
  cv_file_url = excluded.cv_file_url,
  extracted_text = excluded.extracted_text,
  ai_status = excluded.ai_status,
  submitted_at = excluded.submitted_at;

delete from public.applications
where id = '55555555-5555-5555-5555-555555555553';

delete from storage.objects
where bucket_id = 'resumes'
  and name in (
    '22222222-2222-2222-2222-222222222222/55555555-5555-5555-5555-555555555551_cv_candidate_one.pdf',
    '33333333-3333-3333-3333-333333333333/55555555-5555-5555-5555-555555555552_cv_candidate_two.pdf',
    '33333333-3333-3333-3333-333333333333/55555555-5555-5555-5555-555555555552_cv_candidate_two.docx',
    '22222222-2222-2222-2222-222222222222/55555555-5555-5555-5555-555555555553_cv_candidate_one_v2.pdf'
  );

insert into storage.objects (
  bucket_id,
  name,
  owner,
  metadata
)
values
  (
    'resumes',
    '22222222-2222-2222-2222-222222222222/55555555-5555-5555-5555-555555555551_cv_candidate_one.pdf',
    '22222222-2222-2222-2222-222222222222',
    '{"mimetype":"application/pdf","size":245760}'::jsonb
  ),
  (
    'resumes',
    '33333333-3333-3333-3333-333333333333/55555555-5555-5555-5555-555555555552_cv_candidate_two.pdf',
    '33333333-3333-3333-3333-333333333333',
    '{"mimetype":"application/pdf","size":198640}'::jsonb
  )
on conflict (bucket_id, name) do update
set
  owner = excluded.owner,
  metadata = excluded.metadata,
  updated_at = timezone('utc', now());

insert into public.analysis_results (
  id,
  application_id,
  match_score,
  predicted_level,
  strengths,
  weaknesses,
  ranking_score,
  processed_at,
  raw_response
)
values (
  '66666666-6666-6666-6666-666666666661',
  '55555555-5555-5555-5555-555555555551',
  84,
  'Mid',
  array['Clear project impact statements', 'Relevant frontend stack alignment'],
  array['Could add stronger testing signals', 'No leadership examples'],
  8.4,
  timezone('utc', now()) - interval '2 days',
  '{"provider":"mock-ai","status":"success","source":"seed"}'::jsonb
)
on conflict (application_id) do update
set
  match_score = excluded.match_score,
  predicted_level = excluded.predicted_level,
  strengths = excluded.strengths,
  weaknesses = excluded.weaknesses,
  ranking_score = excluded.ranking_score,
  processed_at = excluded.processed_at,
  raw_response = excluded.raw_response;

delete from public.audit_logs
where target_id in (
  '44444444-4444-4444-4444-444444444441'::uuid,
  '44444444-4444-4444-4444-444444444442'::uuid,
  '44444444-4444-4444-4444-444444444443'::uuid,
  '55555555-5555-5555-5555-555555555551'::uuid,
  '55555555-5555-5555-5555-555555555552'::uuid
)
and action in ('CREATE_JOB', 'SUBMIT_APPLICATION', 'AI_RESULT_STORED', 'AI_PROCESSING_FAILED');

insert into public.audit_logs (actor_id, action, target_type, target_id, details, created_at)
values
  (
    '11111111-1111-1111-1111-111111111111',
    'CREATE_JOB',
    'job',
    '44444444-4444-4444-4444-444444444441',
    '{"title":"Frontend Developer"}'::jsonb,
    timezone('utc', now()) - interval '7 days'
  ),
  (
    '11111111-1111-1111-1111-111111111111',
    'CREATE_JOB',
    'job',
    '44444444-4444-4444-4444-444444444442',
    '{"title":"Backend Developer"}'::jsonb,
    timezone('utc', now()) - interval '6 days'
  ),
  (
    '11111111-1111-1111-1111-111111111111',
    'CREATE_JOB',
    'job',
    '44444444-4444-4444-4444-444444444443',
    '{"title":"QA Automation Engineer"}'::jsonb,
    timezone('utc', now()) - interval '5 days'
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'SUBMIT_APPLICATION',
    'application',
    '55555555-5555-5555-5555-555555555551',
    '{"job_id":"44444444-4444-4444-4444-444444444441"}'::jsonb,
    timezone('utc', now()) - interval '3 days'
  ),
  (
    '33333333-3333-3333-3333-333333333333',
    'SUBMIT_APPLICATION',
    'application',
    '55555555-5555-5555-5555-555555555552',
    '{"job_id":"44444444-4444-4444-4444-444444444442"}'::jsonb,
    timezone('utc', now()) - interval '2 days'
  ),
  (
    '11111111-1111-1111-1111-111111111111',
    'AI_RESULT_STORED',
    'application',
    '55555555-5555-5555-5555-555555555551',
    '{"match_score":84}'::jsonb,
    timezone('utc', now()) - interval '2 days'
  ),
  (
    '11111111-1111-1111-1111-111111111111',
    'AI_PROCESSING_FAILED',
    'application',
    '55555555-5555-5555-5555-555555555552',
    '{"reason":"mock timeout"}'::jsonb,
    timezone('utc', now()) - interval '2 days'
  );

-- Re-enable webhook trigger after deterministic seeding.
do $$
begin
  if exists (
    select 1
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = 'applications'
      and t.tgname = 'trg_invoke_handle_ai_response'
      and not t.tgisinternal
  ) then
    execute 'alter table public.applications enable trigger trg_invoke_handle_ai_response';
  end if;
end
$$;

commit;
