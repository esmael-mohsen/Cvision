import '../../style.css'
import { getAuthErrorMessage, getSession } from '../../auth/auth-service'
import { getJobDetails } from '../../services/jobs-service'
import { uploadCVFile, createApplication, deleteCVFile, hasAppliedToJob } from '../../lib/application'
import { supabase } from '../../lib/supabaseClient'
import { renderAuthAppBar } from '../components/appbar'

const titleElement = document.querySelector('#job-details-title')
const companyElement = document.querySelector('#job-details-company')
const metaElement = document.querySelector('#job-details-meta')
const statusElement = document.querySelector('#job-details-status')
const applicantsCountElement = document.querySelector('#job-details-applicants-count')
const locationElement = document.querySelector('#job-details-location')
const typeElement = document.querySelector('#job-details-type')
const remoteElement = document.querySelector('#job-details-remote')
const createdAtElement = document.querySelector('#job-details-created-at')
const salaryElement = document.querySelector('#job-details-salary')
const deadlineElement = document.querySelector('#job-details-deadline')
const updatedAtElement = document.querySelector('#job-details-updated-at')
const descriptionElement = document.querySelector('#job-details-description')
const requirementsElement = document.querySelector('#job-details-requirements')
const skillsElement = document.querySelector('#job-details-skills')
const jobApplicationForm = document.querySelector('#job-application-form')
const applyButton = document.querySelector('#job-apply-button')
const cvUploadInput = document.querySelector('#cv-upload')
const cvUploadError = document.querySelector('#cv-upload-error')
const loginLink = document.querySelector('#job-login-link')
const feedback = document.querySelector('#job-details-feedback')
const loadErrorBanner = document.querySelector('#job-details-error')
const retryLoadButton = document.querySelector('#job-details-retry')

const url = new URL(window.location.href)
const jobId = url.searchParams.get('id')
const returnToCurrentPage = `${window.location.pathname}${window.location.search}`

if (loginLink) {
  loginLink.href = `/login.html?next=${encodeURIComponent(returnToCurrentPage)}`
}

let activeJob = null

async function ensureAuthenticatedAccess() {
  const { data, error } = await getSession()

  if (error || !data?.session?.user?.id) {
    window.location.assign(`/login.html?next=${encodeURIComponent(returnToCurrentPage)}`)
    return false
  }

  return true
}

function resetApplyControls() {
  applyButton.disabled = true
  applyButton.querySelector('#job-apply-text').textContent = 'Apply'
  loginLink.classList.add('hidden')
}

function formatDate(value) {
  if (!value) {
    return 'Unknown'
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return 'Unknown'
  }

  return date.toLocaleDateString()
}

function normalizeFieldList(value) {
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item || '').trim())
      .filter(Boolean)
  }

  if (typeof value === 'string') {
    const trimmedValue = value.trim()
    if (!trimmedValue) {
      return []
    }

    try {
      const parsed = JSON.parse(trimmedValue)
      if (Array.isArray(parsed)) {
        return parsed
          .map((item) => String(item || '').trim())
          .filter(Boolean)
      }
    } catch {
      // Not JSON text, continue with simple text split.
    }

    return trimmedValue
      .split(/\r?\n|,/)
      .map((item) => item.trim())
      .filter(Boolean)
  }

  if (value && typeof value === 'object') {
    return Object.values(value)
      .map((item) => String(item || '').trim())
      .filter(Boolean)
  }

  return []
}

function renderRequirements(items) {
  if (!requirementsElement) {
    return
  }

  if (!items.length) {
    requirementsElement.innerHTML = '<li class="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-400">No specific requirements were listed.</li>'
    return
  }

  requirementsElement.innerHTML = items
    .map((item) => `
      <li class="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
        <span class="mt-1 h-2 w-2 shrink-0 rounded-full bg-cyan-400"></span>
        <span>${item}</span>
      </li>
    `)
    .join('')
}

function renderSkills(items) {
  if (!skillsElement) {
    return
  }

  if (!items.length) {
    skillsElement.innerHTML = '<span class="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">No skills specified</span>'
    return
  }

  skillsElement.innerHTML = items
    .map((item) => `<span class="rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-200">${item}</span>`)
    .join('')
}

function formatStatus(status) {
  const normalizedStatus = String(status || '').trim().toUpperCase()
  if (!normalizedStatus) {
    return 'OPEN'
  }

  return normalizedStatus.replaceAll('_', ' ')
}

function formatJobType(jobType) {
  const normalizedType = String(jobType || '').trim().toUpperCase()
  if (!normalizedType) {
    return 'Not specified'
  }

  return normalizedType.replaceAll('_', ' ')
}

function formatWorkModel(job) {
  if (job?.is_remote === true) {
    return 'Remote'
  }

  const locationText = String(job?.location || '').toLowerCase()
  if (locationText.includes('hybrid')) {
    return 'Hybrid'
  }

  return 'On-site'
}

function setApplicantsCount(value) {
  if (!applicantsCountElement) {
    return
  }

  applicantsCountElement.textContent = String(value)
}

async function loadApplicantsCount(currentJobId) {
  if (!currentJobId) {
    setApplicantsCount('0')
    return
  }

  setApplicantsCount('Loading...')

  const { data, error } = await supabase.rpc('get_job_applications_count', {
    target_job_id: currentJobId,
  })

  if (!error && Number.isFinite(Number(data))) {
    setApplicantsCount(Math.max(0, Number(data)))
    return
  }

  if (error) {
    console.warn('RPC applicants KPI unavailable, falling back to count query:', error)
  }

  const fallback = await supabase
    .from('job_applications')
    .select('id', { head: true, count: 'exact' })
    .eq('job_id', currentJobId)

  if (!fallback.error && typeof fallback.count === 'number') {
    setApplicantsCount(fallback.count)
    return
  }

  setApplicantsCount('--')
}

function setApplyLoading(isLoading) {
  applyButton.disabled = isLoading
  applyButton.querySelector('#job-apply-text').textContent = isLoading ? 'Applying...' : 'Apply'
}

function markAlreadyAppliedState(application = null) {
  if (!applyButton) {
    return
  }

  applyButton.disabled = true
  applyButton.querySelector('#job-apply-text').textContent = 'Applied'
  applyButton.classList.add('opacity-60', 'cursor-not-allowed')

  if (cvUploadInput) {
    cvUploadInput.disabled = true
  }

  if (cvUploadError) {
    cvUploadError.classList.add('hidden')
    cvUploadError.textContent = ''
  }

  // Keep the UX silent: no duplicate error/success banner, just locked "Applied" state.
  hideFeedback()
}

async function syncAppliedState(userId, currentJobId) {
  if (!userId || !currentJobId || !applyButton) {
    return
  }

  const { hasApplied, application, error } = await hasAppliedToJob({ userId, jobId: currentJobId })

  if (error) {
    console.warn('Could not check existing application state:', error)
    return
  }

  if (hasApplied) {
    markAlreadyAppliedState(application)
  }
}

function showFeedback(message, tone = 'neutral') {
  feedback.classList.remove('hidden', 'border-rose-500/40', 'bg-rose-500/10', 'text-rose-200', 'border-emerald-500/40', 'bg-emerald-500/10', 'text-emerald-200')

  if (tone === 'error') {
    feedback.classList.add('border-rose-500/40', 'bg-rose-500/10', 'text-rose-200')
  } else if (tone === 'success') {
    feedback.classList.add('border-emerald-500/40', 'bg-emerald-500/10', 'text-emerald-200')
  }

  feedback.textContent = message
}

function hideFeedback() {
  feedback.classList.add('hidden')
  feedback.textContent = ''
}

function hideLoadError() {
  loadErrorBanner.classList.add('hidden')
  loadErrorBanner.textContent = ''
  retryLoadButton.classList.add('hidden')
}

function showLoadError(message, { canRetry = false } = {}) {
  loadErrorBanner.textContent = message
  loadErrorBanner.classList.remove('hidden')
  retryLoadButton.classList.toggle('hidden', !canRetry)
}

function setLoadingState() {
  metaElement.textContent = `Job ID: ${jobId}`
  titleElement.textContent = 'Loading job details...'
  companyElement.textContent = ''
  statusElement.textContent = 'Loading...'
  setApplicantsCount('Loading...')
  locationElement.textContent = 'Loading...'
  typeElement.textContent = 'Loading...'
  remoteElement.textContent = 'Loading...'
  createdAtElement.textContent = 'Loading...'
  salaryElement.textContent = 'Loading...'
  deadlineElement.textContent = 'Loading...'
  updatedAtElement.textContent = 'Loading...'
  descriptionElement.textContent = 'Fetching the latest job information...'
  renderRequirements([])
  renderSkills([])
  resetApplyControls()
}

function setMissingState() {
  activeJob = null
  metaElement.textContent = 'Missing job identifier'
  titleElement.textContent = 'Unable to load this job'
  companyElement.textContent = ''
  statusElement.textContent = 'Unknown'
  setApplicantsCount('--')
  locationElement.textContent = 'Unknown'
  typeElement.textContent = 'Unknown'
  remoteElement.textContent = 'Unknown'
  createdAtElement.textContent = 'Unknown'
  salaryElement.textContent = 'Unknown'
  deadlineElement.textContent = 'Unknown'
  updatedAtElement.textContent = 'Unknown'
  descriptionElement.textContent = 'This page expects a valid job id in the URL query string.'
  renderRequirements([])
  renderSkills([])
  resetApplyControls()
}

function setNotFoundState() {
  activeJob = null
  metaElement.textContent = `Job ID: ${jobId}`
  titleElement.textContent = 'Job not found'
  companyElement.textContent = ''
  statusElement.textContent = 'Unavailable'
  setApplicantsCount('--')
  locationElement.textContent = 'Unknown'
  typeElement.textContent = 'Unknown'
  remoteElement.textContent = 'Unknown'
  createdAtElement.textContent = 'Unknown'
  salaryElement.textContent = 'Unknown'
  deadlineElement.textContent = 'Unknown'
  updatedAtElement.textContent = 'Unknown'
  descriptionElement.textContent = 'The selected job is unavailable or no longer open.'
  renderRequirements([])
  renderSkills([])
  resetApplyControls()
}

function setTemporaryUnavailableState() {
  activeJob = null
  metaElement.textContent = `Job ID: ${jobId}`
  titleElement.textContent = 'Job details are temporarily unavailable'
  companyElement.textContent = ''
  statusElement.textContent = 'Unavailable'
  setApplicantsCount('--')
  locationElement.textContent = 'Unavailable'
  typeElement.textContent = 'Unavailable'
  remoteElement.textContent = 'Unavailable'
  createdAtElement.textContent = 'Unavailable'
  salaryElement.textContent = 'Unavailable'
  deadlineElement.textContent = 'Unavailable'
  updatedAtElement.textContent = 'Unavailable'
  descriptionElement.textContent = 'We could not load this job right now. Please retry to fetch the latest details.'
  renderRequirements([])
  renderSkills([])
  resetApplyControls()
}

function renderJob(job) {
  const jobType = formatJobType(job.job_type)
  const requirements = normalizeFieldList(job.requirements)
  const skills = normalizeFieldList(job.skills)
  const normalizedStatus = formatStatus(job.status)
  const salaryText = String(job.salary_range || '').trim() || 'Not specified'

  metaElement.textContent = `${normalizedStatus} | Job ID: ${job.id}`
  titleElement.textContent = job.title || 'Untitled role'
  companyElement.textContent = job.company || 'Unknown company'
  statusElement.textContent = normalizedStatus
  locationElement.textContent = job.location || 'Not specified'
  typeElement.textContent = jobType || 'Not specified'
  remoteElement.textContent = formatWorkModel(job)
  createdAtElement.textContent = formatDate(job.created_at)
  salaryElement.textContent = salaryText
  deadlineElement.textContent = formatDate(job.deadline)
  updatedAtElement.textContent = formatDate(job.updated_at || job.created_at)
  descriptionElement.textContent = job.description || 'No job description was provided.'
  renderRequirements(requirements)
  renderSkills(skills)
  applyButton.disabled = false
  applyButton.classList.remove('opacity-60', 'cursor-not-allowed')
}

function isNotFoundError(error) {
  const errorCode = String(error?.code || '')
  const errorMessage = String(error?.message || '').toLowerCase()

  if (errorCode === 'PGRST116') {
    return true
  }

  return errorMessage.includes('no rows') || errorMessage.includes('not found')
}

async function loadJobDetails() {
  if (!jobId) {
    hideFeedback()
    hideLoadError()
    setMissingState()
    showLoadError('A job id is required in the URL to load details.')
    return
  }

  setLoadingState()
  hideFeedback()
  hideLoadError()

  try {
    const { data, error } = await getJobDetails(jobId)

    if (error || !data || data.is_active === false) {
      if (error && isNotFoundError(error)) {
        setNotFoundState()
        showLoadError('This job is unavailable or no longer open.')
      } else if (!data || data.is_active === false) {
        setNotFoundState()
        showLoadError('This job is unavailable or no longer open.')
      } else {
        setTemporaryUnavailableState()
        showLoadError('We could not load this job right now. Please retry.', { canRetry: true })
      }

      return
    }

    if (!data) {
      setNotFoundState()
      showLoadError('This job is unavailable or no longer open.')
      return
    }

    activeJob = data
    hideLoadError()
    renderJob(data)
    await loadApplicantsCount(data.id)

    const user = await requireAuthenticatedUser()
    if (user?.id) {
      await syncAppliedState(user.id, data.id)
    }
  } catch {
    setTemporaryUnavailableState()
    showLoadError('We could not load this job right now. Please retry.', { canRetry: true })
  }
}

async function requireAuthenticatedUser() {
  const { data, error } = await getSession()

  if (error) {
    throw new Error(getAuthErrorMessage(error, 'generic'))
  }

  const session = data?.session
  if (!session?.user?.id) {
    return null
  }

  return session.user
}

async function handleApply(event) {
  if (event) event.preventDefault();
  hideFeedback();
  if (cvUploadError) {
    cvUploadError.classList.add('hidden');
    cvUploadError.textContent = '';
  }

  if (!activeJob?.id) {
    showFeedback('Job details are not ready yet. Please wait and try again.', 'error')
    return
  }

  const user = await requireAuthenticatedUser()

  if (!user) {
    showFeedback('Please log in before applying for this role.', 'error')
    loginLink.classList.remove('hidden')
    return
  }

  loginLink.classList.add('hidden')

  const { hasApplied, application, error: hasAppliedError } = await hasAppliedToJob({
    userId: user.id,
    jobId: activeJob.id
  })

  if (hasAppliedError) {
    // Continue submit flow and rely on DB uniqueness as a fallback.
    console.warn('Application pre-check failed, proceeding with guarded submit:', hasAppliedError)
  }

  if (!hasAppliedError && hasApplied) {
    markAlreadyAppliedState(application)
    return
  }

  const file = cvUploadInput?.files?.[0];
  if (!file) {
    if (cvUploadError) {
      cvUploadError.textContent = 'Please select a CV file to upload.';
      cvUploadError.classList.remove('hidden');
    }
    return;
  }

  // Phase 4: Client-side validation
  const maxSizeBytes = 5 * 1024 * 1024; // 5MB
  if (file.size > maxSizeBytes) {
    if (cvUploadError) {
      cvUploadError.textContent = 'File size must not exceed 5MB.';
      cvUploadError.classList.remove('hidden');
    }
    return;
  }

  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];
  const allowedExtensions = ['pdf', 'doc', 'docx'];
  const fileExt = file.name.split('.').pop().toLowerCase();
  
  if (!allowedTypes.includes(file.type) && !allowedExtensions.includes(fileExt)) {
    if (cvUploadError) {
      cvUploadError.textContent = 'Unsupported file type. Please upload a PDF or Word document.';
      cvUploadError.classList.remove('hidden');
    }
    return;
  }

  setApplyLoading(true)

  try {
    // Upload CV file
    const { path: cvPath, error: uploadError } = await uploadCVFile(file, user.id)
    if (uploadError || !cvPath) {
      const errorMsg = uploadError?.message || 'File upload failed. Please try again.'
      if (cvUploadError) {
        cvUploadError.textContent = errorMsg;
        cvUploadError.classList.remove('hidden');
      } else {
        showFeedback(errorMsg, 'error');
      }
      return;
    }

    // Create application record
    const { error: dbError } = await createApplication({
      userId: user.id,
      jobId: activeJob.id,
      cvFileUrl: cvPath
    })

    if (dbError) {
      // Phase 5: Cleanup orphan file on DB create failure
      void deleteCVFile(cvPath).catch(console.error);

      const errorMessage = String(dbError.message || '').toLowerCase()

      if (dbError.code === 'ALREADY_APPLIED' || dbError.code === '23505' || errorMessage.includes('duplicate')) {
        markAlreadyAppliedState()
      } else if (errorMessage.includes('fetch') || errorMessage.includes('network')) {
        showFeedback('Network connection lost. The application could not be saved.', 'error')
      } else {
        showFeedback('Application failed. Please try again in a moment.', 'error')
      }

      // Reset file input UI on failure
      if (cvUploadInput) cvUploadInput.value = '';
      return
    }

    showFeedback('Application submitted successfully.', 'success')
    applyButton.disabled = true
    applyButton.querySelector('#job-apply-text').textContent = 'Applied'
    if (cvUploadInput) cvUploadInput.disabled = true;
  } catch (error) {
    showFeedback(error?.message || 'Unable to process your request right now. Please try again.', 'error')
  } finally {
    if (applyButton.querySelector('#job-apply-text').textContent !== 'Applied') {
      setApplyLoading(false)
    }
  }
}

if (jobApplicationForm) {
  jobApplicationForm.addEventListener('submit', handleApply)
} else if (applyButton) {
  // Graceful fallback if form is missing
  applyButton.addEventListener('click', handleApply)
}

retryLoadButton.addEventListener('click', () => {
  void loadJobDetails()
})

async function initJobDetailsPage() {
  const canAccess = await ensureAuthenticatedAccess()
  if (!canAccess) {
    return
  }

  void loadJobDetails()
}

const appbarRoot = document.querySelector('#appbar-root')
  if (appbarRoot) renderAuthAppBar({ container: appbarRoot, active: 'jobs' })

void initJobDetailsPage()


