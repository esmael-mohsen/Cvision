-- T006 Update Supabase RLS policies for jobs table (allow Public/Authenticated SELECT only where is_active = true, allow Admin full CRUD)

-- Drop the overly permissive SELECT policy
DROP POLICY IF EXISTS "jobs_select_authenticated" ON public.jobs;

-- Create restrictive rule for public/authenticated jobs viewing
CREATE POLICY "jobs_select_authenticated"
ON public.jobs
FOR SELECT
TO authenticated
USING (
    is_active = true OR public.is_admin_user()
);

-- Note: Admin INSERT, UPDATE, DELETE policies already exist and cover full CRUD via is_admin_user() check.
