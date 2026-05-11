-- Add is_active flag for soft-delete (archive) functionality
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

-- Ensure an index on it to optimize filtering
CREATE INDEX IF NOT EXISTS idx_jobs_is_active ON jobs(is_active);
