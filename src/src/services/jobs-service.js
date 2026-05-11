import { supabase } from '../lib/supabaseClient'

function isLifecycleColumnMissing(error) {
  const message = String(error?.message || '').toLowerCase()
  return message.includes('lifecycle_state') && message.includes('column')
}

function isDeadlineActive(deadline) {
  if (!deadline) return true
  const deadlineTimestamp = Date.parse(deadline)
  if (Number.isNaN(deadlineTimestamp)) return true
  return deadlineTimestamp >= Date.now()
}

function normalizeFilters(filters = {}) {
  return {
    query: String(filters.query || '').trim(),
    location: String(filters.location || '').trim(),
    jobType: String(filters.jobType || '').trim(),
    remoteOnly: Boolean(filters.remoteOnly),
  }
}

function applyListingFilters(query, normalizedFilters) {
  let result = query

  if (normalizedFilters.query) {
    const escapedQuery = normalizedFilters.query.replaceAll(',', '\\,')
    result = result.or(`title.ilike.%${escapedQuery}%,company.ilike.%${escapedQuery}%`)
  }

  if (normalizedFilters.location) {
    result = result.ilike('location', `%${normalizedFilters.location}%`)
  }

  if (normalizedFilters.jobType) {
    result = result.eq('job_type', normalizedFilters.jobType)
  }

  if (normalizedFilters.remoteOnly) {
    result = result.eq('is_remote', true)
  }

  return result
}

function withDeadlineFilteredData(result) {
  if (!Array.isArray(result?.data)) {
    return result
  }

  return {
    ...result,
    data: result.data.filter((job) => isDeadlineActive(job?.deadline)),
  }
}

export async function getJobs({ limit = 10, offset = 0, filters = {} } = {}) {
  const from = Math.max(0, offset)
  const pageSize = Math.max(1, limit)
  const to = from + pageSize - 1
  const normalizedFilters = normalizeFilters(filters)

  const baseQuery = applyListingFilters(
    supabase
      .from('jobs')
      .select('id, title, company, location, job_type, is_remote, created_at, status, deadline, lifecycle_state')
      .eq('status', 'OPEN')
      .eq('is_active', true)
      .eq('lifecycle_state', 'ACTIVE'),
    normalizedFilters,
  )

  const primaryResult = await baseQuery
    .order('created_at', { ascending: false })
    .range(from, to)

  if (!isLifecycleColumnMissing(primaryResult.error)) {
    return withDeadlineFilteredData(primaryResult)
  }

  const fallbackQuery = applyListingFilters(
    supabase
      .from('jobs')
      .select('id, title, company, location, job_type, is_remote, created_at, status, deadline')
      .eq('status', 'OPEN')
      .eq('is_active', true),
    normalizedFilters,
  )

  const fallbackResult = await fallbackQuery
    .order('created_at', { ascending: false })
    .range(from, to)

  return withDeadlineFilteredData(fallbackResult)
}

export async function getJobDetails(_jobId) {
  const jobId = String(_jobId || '').trim()

  if (!jobId) {
    return {
      data: null,
      error: new Error('jobId is required to fetch job details.'),
    }
  }

  const primaryResult = await supabase
    .from('jobs')
    .select('id, title, company, description, requirements, skills, location, job_type, salary_range, deadline, is_remote, created_at, updated_at, status, is_active, lifecycle_state')
    .eq('id', jobId)
    .eq('status', 'OPEN')
    .eq('is_active', true)
    .eq('lifecycle_state', 'ACTIVE')
    .maybeSingle()

  if (!isLifecycleColumnMissing(primaryResult.error)) {
    if (primaryResult.data && !isDeadlineActive(primaryResult.data.deadline)) {
      return {
        data: null,
        error: new Error('This job is no longer accepting applications.'),
      }
    }

    return primaryResult
  }

  const fallbackResult = await supabase
    .from('jobs')
    .select('id, title, company, description, requirements, skills, location, job_type, salary_range, deadline, is_remote, created_at, updated_at, status, is_active')
    .eq('id', jobId)
    .eq('status', 'OPEN')
    .eq('is_active', true)
    .maybeSingle()

  if (fallbackResult.data && !isDeadlineActive(fallbackResult.data.deadline)) {
    return {
      data: null,
      error: new Error('This job is no longer accepting applications.'),
    }
  }

  return fallbackResult
}

export async function applyForJob(_jobId, _userId) {
  const jobId = String(_jobId || '').trim()
  const userId = String(_userId || '').trim()

  if (!jobId || !userId) {
    return {
      data: null,
      error: new Error('jobId and userId are required to apply for a job.'),
    }
  }

  return supabase
    .from('job_applications')
    .insert({
      job_id: jobId,
      user_id: userId,
      status: 'APPLIED',
    })
    .select('id, job_id, user_id, status, applied_at')
    .maybeSingle()
}
