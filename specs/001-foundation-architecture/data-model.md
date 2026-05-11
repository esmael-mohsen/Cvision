# Data Model: CVision Core Entities

The MVP uses a Supabase-managed PostgreSQL database.

## System Entities

1. **profiles**
   - \id\ (UUID, Primary Key, references auth.users)
   - \ull_name\ (Text, Not Null)
   - \email\ (Text, Not Null, Unique)
   - \ole\ (Text, Default: 'user' - CHECK: IN ('user', 'admin'))
   - \created_at\ (Timestamp with Time Zone, Default: now())

2. **jobs**
   - \id\ (UUID, Primary Key)
   - \	itle\ (Text, Not Null)
   - \company\ (Text, Not Null)
   - \description\ (Text, Not Null)
   - \equirements\ (JSONB or Text Array)
   - \skills\ (JSONB or Text Array)
   - \location\ (Text)
   - \job_type\ (Text)
   - \salary_range\ (Text)
   - \deadline\ (Timestamp with Time Zone, Not Null)
   - \created_by\ (UUID, references profiles.id)
   - \created_at\ (Timestamp with Time Zone)
   - \updated_at\ (Timestamp with Time Zone)

3. **applications**
   - \id\ (UUID, Primary Key)
   - \user_id\ (UUID, references profiles.id)
   - \job_id\ (UUID, references jobs.id)
   - \cv_file_url\ (Text, Not Null - bucket relative path)
   - \extracted_text\ (Text)
   - \i_status\ (Text, Default: 'pending' - CHECK: IN ('pending', 'processing', 'completed', 'failed'))
   - \submitted_at\ (Timestamp with Time Zone)

4. **analysis_results**
   - \id\ (UUID, Primary Key)
   - \pplication_id\ (UUID, references applications.id, Unique)
   - \match_score\ (Integer, 0-100)
   - \predicted_level\ (Text - e.g., 'Junior', 'Mid', 'Senior')
   - \strengths\ (Text Array)
   - \weaknesses\ (Text Array)
   - \anking_score\ (Numeric, sortable priority)
   - \processed_at\ (Timestamp with Time Zone)
   - \aw_response\ (JSONB)

5. **audit_logs**
   - \id\ (UUID, Primary Key)
   - \ctor_id\ (UUID, references profiles.id)
   - \ction\ (Text, e.g., 'UPDATE_JOB', 'LOGIN')
   - \	arget_type\ (Text, e.g., 'job', 'application')
   - \	arget_id\ (UUID)
   - \details\ (JSONB)
   - \created_at\ (Timestamp with Time Zone)

## Storage Buckets
- Bucket Name: \esumes\
- File Path Pattern: \{user_id}/{application_id}_{filename}.pdf\
- Policy:
  - Users can read/write their own \user_id\ folder items (up to 10MB, strictly \.pdf\ / \.docx\).
  - Admins can read all resumes.
