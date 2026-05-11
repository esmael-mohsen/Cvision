import '../../style.css'
import { getSession } from '../../auth/auth-service'
import { supabase } from '../../lib/supabaseClient'
import { renderAuthAppBar } from '../components/appbar'

const appBarRoot = document.querySelector('#appbar-root')
const listRoot = document.querySelector('#applications-list')
const emptyState = document.querySelector('#applications-empty')
const errorBanner = document.querySelector('#applications-error')
const kpiInReviewCount = document.querySelector('#kpi-in-review-count')
const kpiAcceptedCount = document.querySelector('#kpi-accepted-count')
const kpiTotalCount = document.querySelector('#kpi-total-count')
const statusSummarySection = document.querySelector('#applications-status-summary')
const statusSummaryNote = document.querySelector('#status-summary-note')
const statusCountApplied = document.querySelector('#status-count-applied')
const statusCountPending = document.querySelector('#status-count-pending')
const statusCountAccepted = document.querySelector('#status-count-accepted')
const statusCountRejected = document.querySelector('#status-count-rejected')

const APPLICATION_STATUSES = ['APPLIED', 'PENDING', 'ACCEPTED', 'REJECTED']

renderAuthAppBar({ container: appBarRoot, active: 'applications' })

function showError(message) {
  errorBanner.textContent = message
  errorBanner.classList.remove('hidden')
}

function hideError() {
  errorBanner.textContent = ''
  errorBanner.classList.add('hidden')
}

function normalizeStatus(status) {
  const normalized = String(status || '').trim().toUpperCase()

  if (normalized === 'REVIEWING') {
    return 'PENDING'
  }

  if (APPLICATION_STATUSES.includes(normalized)) {
    return normalized
  }

  return 'PENDING'
}

function getStatusBadgeConfig(status) {
  const normalizedStatus = normalizeStatus(status)

  if (normalizedStatus === 'ACCEPTED') {
    return {
      label: 'Accepted',
      classes: 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
    }
  }

  if (normalizedStatus === 'REJECTED') {
    return {
      label: 'Rejected',
      classes: 'border-rose-400/40 bg-rose-500/20 text-rose-200'
    }
  }

  if (normalizedStatus === 'PENDING') {
    return {
      label: 'Under Review',
      classes: 'border-amber-400/40 bg-amber-500/20 text-amber-200'
    }
  }

  return {
    label: 'Applied',
    classes: 'border-blue-400/40 bg-blue-500/20 text-blue-200'
  }
}

function getStatusTrackerMarkup(status) {
  const normalizedStatus = normalizeStatus(status)
  const isRejected = normalizedStatus === 'REJECTED'

  const appliedReached = true
  const pendingReached = ['PENDING', 'ACCEPTED', 'REJECTED'].includes(normalizedStatus)
  const finalReached = ['ACCEPTED', 'REJECTED'].includes(normalizedStatus)

  const finalLabel = isRejected ? 'Rejected' : 'Accepted'
  const finalActiveClasses = isRejected ? 'bg-rose-400 ring-rose-300/40' : 'bg-emerald-400 ring-emerald-300/40'
  const finalTextClasses = isRejected ? 'text-rose-200' : 'text-emerald-200'

  const appliedDotClasses = appliedReached ? 'bg-blue-400 ring-blue-300/40' : 'bg-slate-600'
  const pendingDotClasses = pendingReached ? 'bg-amber-400 ring-amber-300/40' : 'bg-slate-600'
  const finalDotClasses = finalReached ? finalActiveClasses : 'bg-slate-600'
  const appliedTextClasses = appliedReached ? 'text-blue-200' : 'text-slate-500'
  const pendingTextClasses = pendingReached ? 'text-amber-200' : 'text-slate-500'
  const finalStepTextClasses = finalReached ? finalTextClasses : 'text-slate-500'

  const appliedConnectorClasses = pendingReached ? 'bg-blue-400/70' : 'bg-slate-700'
  const pendingConnectorClasses = finalReached
    ? (isRejected ? 'bg-rose-400/70' : 'bg-emerald-400/70')
    : 'bg-slate-700'

  return `
    <div class="mt-4 rounded-xl border border-white/10 bg-slate-950/40 p-4">
      <p class="text-[11px] font-semibold uppercase tracking-widest text-slate-400">Application progress</p>
      <div class="mt-3 grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <span class="h-2.5 w-2.5 flex-shrink-0 rounded-full ring-4 ${appliedDotClasses}"></span>
          <span class="truncate text-xs font-medium ${appliedTextClasses}">Applied</span>
        </div>
        <span class="h-[2px] w-6 rounded-full ${appliedConnectorClasses}"></span>
        <div class="flex items-center gap-2 min-w-0">
          <span class="h-2.5 w-2.5 flex-shrink-0 rounded-full ring-4 ${pendingDotClasses}"></span>
          <span class="truncate text-xs font-medium ${pendingTextClasses}">Under Review</span>
        </div>
        <span class="h-[2px] w-6 rounded-full ${pendingConnectorClasses}"></span>
        <div class="flex items-center gap-2 min-w-0">
          <span class="h-2.5 w-2.5 flex-shrink-0 rounded-full ring-4 ${finalDotClasses}"></span>
          <span class="truncate text-xs font-medium ${finalStepTextClasses}">${finalLabel}</span>
        </div>
      </div>
    </div>
  `
}

function buildStatusStats(records) {
  const stats = {
    APPLIED: 0,
    PENDING: 0,
    ACCEPTED: 0,
    REJECTED: 0
  }

  records.forEach((record) => {
    const normalizedStatus = normalizeStatus(record?.status)
    stats[normalizedStatus] += 1
  })

  return stats
}

function updateKpisAndStatusSummary(records) {
  const stats = buildStatusStats(records)
  const total = records.length
  const inReview = stats.APPLIED + stats.PENDING

  if (kpiInReviewCount) {
    kpiInReviewCount.textContent = String(inReview)
  }

  if (kpiAcceptedCount) {
    kpiAcceptedCount.textContent = String(stats.ACCEPTED)
  }

  if (kpiTotalCount) {
    kpiTotalCount.textContent = String(total)
  }

  if (statusCountApplied) {
    statusCountApplied.textContent = String(stats.APPLIED)
  }

  if (statusCountPending) {
    statusCountPending.textContent = String(stats.PENDING)
  }

  if (statusCountAccepted) {
    statusCountAccepted.textContent = String(stats.ACCEPTED)
  }

  if (statusCountRejected) {
    statusCountRejected.textContent = String(stats.REJECTED)
  }

  if (!statusSummarySection) {
    return
  }

  if (total === 0) {
    statusSummarySection.classList.add('hidden')
    return
  }

  const note = `${inReview} in review | ${stats.ACCEPTED} accepted | ${stats.REJECTED} rejected`
  if (statusSummaryNote) {
    statusSummaryNote.textContent = note
  }

  statusSummarySection.classList.remove('hidden')
}

function renderApplicationCard(record) {
  const article = document.createElement('article')
  const job = record?.job || {}
  const appliedAt = record?.applied_at ? new Date(record.applied_at).toLocaleDateString() : 'Unknown'
  const jobType = String(job.job_type || 'Unknown').replaceAll('_', ' ')
  const statusConfig = getStatusBadgeConfig(record?.status)
  const statusTracker = getStatusTrackerMarkup(record?.status)

  article.className =
    'rounded-2xl border border-white/10 bg-slate-900/70 p-5 shadow-lg backdrop-blur-xl'

  article.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p class="inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${statusConfig.classes}">${statusConfig.label}</p>
        <h2 class="mt-1 text-xl font-semibold text-white">${job.title || 'Unknown role'}</h2>
        <p class="mt-1 text-sm text-slate-300">${job.company || 'Unknown company'}</p>
      </div>
      <a href="/job-details.html?id=${encodeURIComponent(job.id || '')}" class="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 transition hover:border-cyan-500/50 hover:text-cyan-300">
        View job
      </a>
    </div>
    <div class="mt-4 grid gap-2 sm:grid-cols-3 text-sm text-slate-400">
      <p><span class="text-slate-300">Location:</span> ${job.location || 'Unknown'}</p>
      <p><span class="text-slate-300">Type:</span> ${jobType}</p>
      <p><span class="text-slate-300">Applied:</span> ${appliedAt}</p>
    </div>
    ${statusTracker}
  `

  return article
}

async function fetchApplications(userId) {
  return supabase
    .from('job_applications')
    .select('id, status, applied_at, job:jobs(id, title, company, location, job_type)')
    .eq('user_id', userId)
    .order('applied_at', { ascending: false })
}

async function initApplicationsPage() {
  hideError()

  const { data, error } = await getSession()

  if (error) {
    showError('Unable to verify session. Please login again.')
    window.location.assign('/login.html?next=%2Fapplications.html')
    return
  }

  const userId = data?.session?.user?.id
  if (!userId) {
    window.location.assign('/login.html?next=%2Fapplications.html')
    return
  }

  const { data: applications, error: applicationsError } = await fetchApplications(userId)

  if (applicationsError) {
    showError('Unable to load your applications right now. Please try again later.')
    return
  }

  const records = Array.isArray(applications) ? applications : []
  updateKpisAndStatusSummary(records)

  listRoot.innerHTML = ''

  if (records.length === 0) {
    emptyState.classList.remove('hidden')
    return
  }

  emptyState.classList.add('hidden')

  records.forEach((record) => {
    listRoot.appendChild(renderApplicationCard(record))
  })
}

void initApplicationsPage()
