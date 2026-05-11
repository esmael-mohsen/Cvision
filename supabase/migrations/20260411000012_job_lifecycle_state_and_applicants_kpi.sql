-- Add manual lifecycle state control for jobs and expose applicants KPI helper RPC.

ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS lifecycle_state text;

UPDATE public.jobs
SET lifecycle_state = CASE
  WHEN is_active = true AND deadline IS NOT NULL AND deadline < NOW() THEN 'EXPIRED'
  ELSE 'ACTIVE'
END
WHERE lifecycle_state IS NULL
   OR lifecycle_state NOT IN ('ACTIVE', 'PAUSED', 'EXPIRED');

ALTER TABLE public.jobs
  ALTER COLUMN lifecycle_state SET DEFAULT 'ACTIVE';

ALTER TABLE public.jobs
  ALTER COLUMN lifecycle_state SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'jobs_lifecycle_state_check'
  ) THEN
    ALTER TABLE public.jobs
      ADD CONSTRAINT jobs_lifecycle_state_check
      CHECK (lifecycle_state IN ('ACTIVE', 'PAUSED', 'EXPIRED'));
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_jobs_lifecycle_state
  ON public.jobs (lifecycle_state);

CREATE OR REPLACE FUNCTION public.get_job_applications_count(target_job_id uuid)
RETURNS integer
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::integer
  FROM public.job_applications
  WHERE job_id = target_job_id;
$$;

GRANT EXECUTE ON FUNCTION public.get_job_applications_count(uuid) TO authenticated;
