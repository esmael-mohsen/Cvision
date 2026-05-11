# Data Model: CV Upload and Application Submission

## 1. Storage

### Supabase Storage Bucket: esumes
A new bucket named esumes must be created in Supabase Storage with the following configurations:
- **Public**: False (Files are strictly protected to ensure applicant privacy).
- **Access Policies**:
  - INSERT: Authenticated users can insert files provided they attach their user_id.
  - SELECT: Only the user who uploaded the file, and Admins can read the file.

When a user uploads a CV, the ilename will be generated via a secure random UUID to prevent collision and mask user identity in storage logs.
- Path format: {user_id}/{random-uuid}.pdf or {user_id}/{random-uuid}.docx

## 2. Database Schema

### Table: pplications

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY, Default: gen_random_uuid() | Unique identifier for the application |
| user_id | UUID | FOREIGN KEY REFERENCES uth.users(id) | The applicant |
| job_id | UUID | FOREIGN KEY REFERENCES jobs(id) | The job being applied for |
| cv_file_url | TEXT | NOT NULL | Path reference to the stored file in the esumes bucket |
| extracted_text | TEXT | NULL | Placeholder for future AI extraction |
| i_status | TEXT | NOT NULL, Default: 'pending' | Processing state tracker ('pending', 'processing', 'completed', 'failed') |
| submitted_at | TIMESTAMPTZ | Default: now() | When the application was filed |

**Indexes**:
- Unique constraint / Composite index on (user_id, job_id) to satisfy the requirement preventing duplicate submissions by the same user for the same job.

## 3. RLS (Row Level Security)

**Table pplications**:
- **INSERT**: Authenticated users can insert where user_id equals uth.uid().
- **SELECT**: Users can only see their own applications (user_id = auth.uid()). Admins can see all.
- **UPDATE**: Users can NOT update applications.

## 4. Workflows

1. **Upload**: User submits File -> Client generates UUID/Path -> Client uploads blob to esumes bucket -> Wait for success.
2. **Persist**: Client extracts Path string -> Client inserts row into pplications containing the Path, job_id, and user_id -> Wait for success.
