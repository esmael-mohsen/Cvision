import { supabase } from './supabaseClient';
import { v4 as uuidv4 } from 'uuid';

const APPLICATIONS_TABLE = 'job_applications';

async function requestAiProcessing(application) {
  if (!application?.id) {
    return;
  }

  const payload = {
    application_id: application.id,
    job_id: application.job_id,
    user_id: application.user_id,
    cv_file_url: application.cv_file_url,
  };

  const { error } = await supabase.functions.invoke('process_application', {
    body: payload
  });

  if (error) {
    // Keep submit success path intact; trigger-based processing may still complete.
    console.warn('Direct AI processing invoke failed, relying on DB trigger:', error);
  }
}

function createAlreadyAppliedError() {
  const error = new Error('You have already applied for this job.');
  error.code = 'ALREADY_APPLIED';
  return error;
}

async function lookupExistingApplication(userId, jobId) {
  const { data, error } = await supabase
    .from(APPLICATIONS_TABLE)
    .select('*')
    .eq('user_id', userId)
    .eq('job_id', jobId)
    .limit(1);

  if (error) {
    console.warn('Could not check existing applications:', error);
    return { application: null, error };
  }

  const application = Array.isArray(data) && data.length > 0
    ? { ...data[0], source_table: APPLICATIONS_TABLE }
    : null;

  return { application, error: null };
}

/**
 * Application service containing business logic for submitting applications and CV files.
 */

/**
 * Uploads a CV file to the Supabase 'resumes' bucket.
 * Naming convention: {user_id}/{random-uuid}.[extension]
 * 
 * @param {File} file - The file object to upload (PDF, DOC, DOCX).
 * @param {string} userId - The UUID of the authenticated user.
 * @returns {Promise<{ path: string, error: Error | null }>}
 */
export async function uploadCVFile(file, userId) {
  if (!file || !userId) {
    return { path: null, error: new Error('File and user ID are required') };
  }

  // Validate size
  const maxSizeBytes = 5 * 1024 * 1024; // 5MB
  if (file.size > maxSizeBytes) {
    return { path: null, error: new Error('File size must not exceed 5MB.') };
  }

  // Validate type
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];
  if (!allowedTypes.includes(file.type)) {
    return { path: null, error: new Error('Unsupported file type. Please upload a PDF or Word document.') };
  }

  const fileExt = file.name.split('.').pop();
  const filePath = `${userId}/${uuidv4()}.${fileExt}`;

  const { data, error } = await supabase.storage
    .from('resumes')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false
    });

  return { path: data?.path || null, error };
}

/**
 * Deletes a CV file from the Supabase 'resumes' bucket.
 * 
 * @param {string} path - The file path to delete.
 */
export async function deleteCVFile(path) {
  if (!path) return { error: null };
  const { data, error } = await supabase.storage.from('resumes').remove([path]);
  return { data, error };
}

/**
 * Checks if the user has already submitted an application for the given job.
 *
 * @param {Object} params
 * @param {string} params.userId - Applicant user id
 * @param {string} params.jobId - Job id
 * @returns {Promise<{ hasApplied: boolean, application: Object | null, error: Error | null }>}
 */
export async function hasAppliedToJob({ userId, jobId }) {
  if (!userId || !jobId) {
    return { hasApplied: false, application: null, error: new Error('userId and jobId are required.') };
  }

  const existing = await lookupExistingApplication(userId, jobId);
  if (existing.error) {
    return { hasApplied: false, application: null, error: existing.error };
  }

  return { hasApplied: Boolean(existing.application), application: existing.application, error: null };
}

/**
 * Creates an application record in the database.
 * 
 * @param {Object} params
 * @param {string} params.userId - The applicant's UUID
 * @param {string} params.jobId - The job's UUID
 * @param {string} params.cvFileUrl - The storage path to the uploaded CV
 * @returns {Promise<{ application: Object | null, error: Error | null }>}
 */
export async function createApplication({ userId, jobId, cvFileUrl }) {
  if (!userId || !jobId || !cvFileUrl) {
    return { application: null, error: new Error('Missing required fields for application.') };
  }

  const existingCheck = await hasAppliedToJob({ userId, jobId });
  if (existingCheck.error) {
    return { application: null, error: existingCheck.error };
  }

  if (existingCheck.hasApplied) {
    return { application: existingCheck.application, error: createAlreadyAppliedError() };
  }

  const { data, error } = await supabase
    .from(APPLICATIONS_TABLE)
    .insert([
      {
        user_id: userId,
        job_id: jobId,
        cv_file_url: cvFileUrl,
        status: 'APPLIED'
      }
    ])
    .select()
    .single();

  if (error && (error.code === '23505' || String(error.message || '').toLowerCase().includes('duplicate'))) {
    return { application: null, error: createAlreadyAppliedError() };
  }

  if (!error && data) {
    // Phase 5: T013 - Audit Log Record Creation
    await supabase.from('audit_logs').insert([
      {
        actor_id: userId,
        action: 'application_submitted',
        target_type: 'application',
        target_id: data.id,
        details: { job_id: jobId, cv_file_url: cvFileUrl }
      }
    ]);

    // Fallback start for AI pipeline in case DB webhook trigger is delayed/misconfigured.
    await requestAiProcessing(data);
  }

  return { application: data, error };
}
