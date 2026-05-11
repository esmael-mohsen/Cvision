import { supabaseAdminPortal as supabase } from '../lib/supabaseClient.js';

const APPLICATIONS_TABLE = 'job_applications';
export const APPLICATION_STATUSES = ['APPLIED', 'PENDING', 'ACCEPTED', 'REJECTED'];
const AI_STATUSES = ['pending', 'processing', 'completed', 'failed'];

function toTimestamp(value) {
  if (!value) return 0;
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

function getApplicationDate(application) {
  return application.applied_at || application.submitted_at || application.created_at || null;
}

function normalizeApplicationStatus(status) {
  const normalizedStatus = String(status || '').trim().toUpperCase();

  if (normalizedStatus === 'REVIEWING') {
    return 'PENDING';
  }

  if (APPLICATION_STATUSES.includes(normalizedStatus)) {
    return normalizedStatus;
  }

  return 'PENDING';
}

function normalizeAiStatus(status) {
  const normalizedStatus = String(status || '').trim().toLowerCase();

  if (AI_STATUSES.includes(normalizedStatus)) {
    return normalizedStatus;
  }

  return 'pending';
}

function normalizeAiAnalysis(value) {
  if (!value) {
    return null;
  }

  if (typeof value === 'object' && !Array.isArray(value)) {
    return value;
  }

  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      return null;
    }
  }

  return null;
}

function normalizeApplication(application) {
  return {
    ...application,
    status: normalizeApplicationStatus(application.status),
    ai_status: normalizeAiStatus(application.ai_status),
    ai_analysis: normalizeAiAnalysis(application.ai_analysis),
    applied_at: application.applied_at || application.submitted_at || application.created_at || null
  };
}

function buildLookupMap(records, keyField = 'id') {
  const map = new Map();
  (records || []).forEach(record => {
    if (record && record[keyField] !== undefined && record[keyField] !== null) {
      map.set(record[keyField], record);
    }
  });
  return map;
}

async function fetchTableApplications(tableName) {
  const { data, error } = await supabase.from(tableName).select('*');
  if (error) {
    console.warn(`Could not read ${tableName}:`, error);
  }

  return {
    tableName,
    data: Array.isArray(data) ? data : [],
    error
  };
}

/**
 * Fetch all platform user profiles.
 * @returns {Promise<Array>} Array of user profiles
 */
export async function getProfiles() {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching profiles:', error);
    throw error;
  }
  return data;
}

/**
 * Fetch all job applications joined with corresponding jobs and profiles.      
 * @returns {Promise<Array>} Array of applications
 */
export async function getApplications() {
  const [appsRead, profilesRead, jobsRead] = await Promise.all([
    fetchTableApplications(APPLICATIONS_TABLE),
    supabase.from('profiles').select('*'),
    supabase.from('jobs').select('*')
  ]);

  if (appsRead.error) {
    console.error('Error fetching applications:', appsRead.error);
    throw appsRead.error;
  }

  const applications = appsRead.data.map(application => normalizeApplication(application));

  if (profilesRead.error) {
    console.warn('Could not read profiles for admin applications:', profilesRead.error);
  }

  if (jobsRead.error) {
    console.warn('Could not read jobs for admin applications:', jobsRead.error);
  }

  const profilesById = buildLookupMap(profilesRead.data || []);
  const jobsById = buildLookupMap(jobsRead.data || []);

  const hydratedApplications = applications.map(application => {
    const userId = application.user_id || application.profile_id || application.candidate_id;
    const jobId = application.job_id;

    return {
      ...application,
      profiles: application.profiles || profilesById.get(userId) || null,
      jobs: application.jobs || jobsById.get(jobId) || null
    };
  });

  hydratedApplications.sort((a, b) => toTimestamp(getApplicationDate(b)) - toTimestamp(getApplicationDate(a)));

  return hydratedApplications;
}


/**
 * Fetch all jobs for filter.
 * @returns {Promise<Array>} Array of jobs
 */
export async function getAllJobs() {
  const { data, error } = await supabase.from('jobs').select('id, title, is_active').order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching jobs:', error);
    throw error;
  }
  return data;
}

/**
 * Fetch specific application details.
 * @param {string} appId 
 * @returns {Promise<Object>} Application object
 */
export async function getApplicationDetails(appId) {
  if (!appId) throw new Error('appId is required');

  const { data, error } = await supabase.from(APPLICATIONS_TABLE).select('*').eq('id', appId).maybeSingle();

  if (error) {
    console.error('Error fetching application details:', error);
    throw error;
  }

  if (!data) {
    return null;
  }

  const baseApplication = normalizeApplication(data);

  const [profileRead, jobRead] = await Promise.all([
    baseApplication.user_id
      ? supabase.from('profiles').select('*').eq('id', baseApplication.user_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    baseApplication.job_id
      ? supabase.from('jobs').select('*').eq('id', baseApplication.job_id).maybeSingle()
      : Promise.resolve({ data: null, error: null })
  ]);

  if (profileRead.error) {
    console.warn('Could not map profile for application details:', profileRead.error);
  }

  if (jobRead.error) {
    console.warn('Could not map job for application details:', jobRead.error);
  }

  return {
    ...baseApplication,
    profiles: profileRead.data || null,
    jobs: jobRead.data || null
  };
}

/**
 * Update application status from admin panel.
 * @param {string} appId
 * @param {string} status
 * @returns {Promise<Object>} Updated row with id and status
 */
export async function updateApplicationStatus(appId, status) {
  if (!appId) {
    throw new Error('appId is required');
  }

  const nextStatus = normalizeApplicationStatus(status);
  const updatedAt = new Date().toISOString();

  const { data, error } = await supabase
    .from(APPLICATIONS_TABLE)
    .update({ status: nextStatus, updated_at: updatedAt })
    .eq('id', appId)
    .select('id, status')
    .maybeSingle();

  if (error) {
    console.error('Error updating application status:', error);
    throw error;
  }

  if (!data) {
    throw new Error('Application not found.');
  }

  return {
    ...data,
    status: normalizeApplicationStatus(data.status)
  };
}
