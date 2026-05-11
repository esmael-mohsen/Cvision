import '../../style.css'
import { getSession } from '../../auth/auth-service'
import { getJobs } from '../../services/jobs-service'
import { renderAuthAppBar } from '../components/appbar'
import { renderJobCard } from '../components/job-card'
import { renderEmptyState } from '../components/empty-state'
import { renderSearchFilter, setupSearchFilter } from '../components/search-filter'

const appBarRoot = document.querySelector('#appbar-root')
const feed = document.querySelector('#jobs-feed')
const emptySlot = document.querySelector('#jobs-empty')
const errorBanner = document.querySelector('#jobs-error')
const retryButton = document.querySelector('#jobs-retry')
const loadingBanner = document.querySelector('#jobs-loading')
const sentinel = document.querySelector('#jobs-sentinel')
const filterRoot = document.querySelector('#jobs-filter-root')

renderAuthAppBar({ container: appBarRoot, active: 'jobs' })

const state = {
  page: 0,
  pageSize: 10,
  hasMore: true,
  isLoading: false,
  filters: {
    query: '',
    location: '',
    jobType: '',
    remoteOnly: false,
  },
}

const filterForm = renderSearchFilter({
  container: filterRoot,
  initialFilters: state.filters,
})

let observer = null

async function ensureAuthenticatedAccess() {
  const { data, error } = await getSession()

  if (error || !data?.session?.user?.id) {
    window.location.assign('/login.html?next=%2Fjobs.html')
    return false
  }

  return true
}

function setLoading(isLoading) {
  state.isLoading = isLoading
  loadingBanner.classList.toggle('hidden', !isLoading)
}

function setRetryVisible(isVisible) {
  if (!retryButton) {
    return
  }

  retryButton.classList.toggle('hidden', !isVisible)
}

function showError(message, { canRetry = false } = {}) {
  errorBanner.textContent = message
  errorBanner.classList.remove('hidden')
  setRetryVisible(canRetry)
}

function showTemporaryUnavailableState() {
  emptySlot.classList.remove('hidden')
  emptySlot.innerHTML = ''
  emptySlot.appendChild(
    renderEmptyState({
      title: 'Jobs are temporarily unavailable',
      message: 'We could not load the jobs feed right now. Please retry in a moment.',
    }),
  )
}

function clearMessages() {
  errorBanner.classList.add('hidden')
  errorBanner.textContent = ''
  setRetryVisible(false)
  emptySlot.classList.add('hidden')
  emptySlot.innerHTML = ''
}

function pauseInfiniteScroll() {
  if (observer && sentinel) {
    observer.unobserve(sentinel)
  }
}

function resumeInfiniteScroll() {
  if (observer && sentinel) {
    observer.observe(sentinel)
  }
}

function resetFeed() {
  feed.innerHTML = ''
  state.page = 0
  state.hasMore = true

  resumeInfiniteScroll()
}

function openJobDetails(jobId) {
  const normalizedJobId = String(jobId || '').trim()
  if (!normalizedJobId) {
    return
  }

  const targetUrl = `/job-details.html?id=${encodeURIComponent(normalizedJobId)}`
  window.location.assign(targetUrl)
}

async function loadNextPage({ reset = false } = {}) {
  if (state.isLoading) {
    return
  }

  if (reset) {
    resetFeed()
  }

  if (!state.hasMore) {
    return
  }

  clearMessages()
  setLoading(true)

  const offset = state.page * state.pageSize

  try {
    const { data, error } = await getJobs({
      limit: state.pageSize,
      offset,
      filters: state.filters,
    })

    if (error) {
      throw error
    }

    const jobs = Array.isArray(data) ? data : []

    if (jobs.length === 0 && state.page === 0) {
      emptySlot.classList.remove('hidden')
      emptySlot.appendChild(renderEmptyState())
      state.hasMore = false
      pauseInfiniteScroll()

      return
    }

    jobs.forEach((job) => {
      feed.appendChild(renderJobCard(job, { onOpenDetails: openJobDetails }))
    })

    state.page += 1
    state.hasMore = jobs.length === state.pageSize

    if (!state.hasMore) {
      pauseInfiniteScroll()
    }
  } catch {
    const hasRenderedJobs = feed.childElementCount > 0

    showError(
      hasRenderedJobs
        ? 'We could not load more jobs. Please retry to continue browsing.'
        : 'Unable to load jobs right now. Please retry.',
      { canRetry: true },
    )

    if (!hasRenderedJobs) {
      showTemporaryUnavailableState()
    }

    state.hasMore = false
    pauseInfiniteScroll()
  } finally {
    setLoading(false)
  }
}

if (filterForm) {
  setupSearchFilter({
    form: filterForm,
    onChange(filters) {
      state.filters = filters
      void loadNextPage({ reset: true })
    },
  })
}

if (sentinel) {
  observer = new IntersectionObserver((entries) => {
    const isVisible = entries.some((entry) => entry.isIntersecting)

    if (isVisible) {
      void loadNextPage()
    }
  }, {
    root: null,
    rootMargin: '240px 0px',
    threshold: 0,
  })

  observer.observe(sentinel)
}

if (retryButton) {
  retryButton.addEventListener('click', () => {
    if (state.isLoading) {
      return
    }

    const shouldReset = feed.childElementCount === 0
    state.hasMore = true
    resumeInfiniteScroll()
    void loadNextPage({ reset: shouldReset })
  })
}

async function initJobsPage() {
  const canAccess = await ensureAuthenticatedAccess()
  if (!canAccess) {
    return
  }

  void loadNextPage({ reset: true })
}

void initJobsPage()
