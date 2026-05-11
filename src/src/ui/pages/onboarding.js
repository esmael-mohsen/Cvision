import '../../style.css'
import { getSession } from '../../auth/auth-service'
import {
  getOnboardingProgress,
  hasCompletedOnboarding,
  isOnboardingRequired,
  markOnboardingCompleted,
  setOnboardingProgress,
} from '../onboarding-state'

const steps = [
  {
    badge: 'Welcome',
    title: 'Welcome to CVision',
    description: 'Discover open roles, review job details, and track your application journey in one place.',
    points: [
      'Browse curated opportunities from one unified feed.',
      'Use your profile to manage your candidate journey.',
      'Keep momentum by completing onboarding in under a minute.',
    ],
  },
  {
    badge: 'Discover',
    title: 'Find Relevant Opportunities',
    description: 'Use search and filters to quickly narrow jobs by location, type, and remote preference.',
    points: [
      'Search by role keyword or company in seconds.',
      'Apply location, type, and remote filters to focus results.',
      'Open detailed job descriptions before taking action.',
    ],
  },
  {
    badge: 'Apply',
    title: 'Apply with Confidence',
    description: 'When you are ready, submit your application natively and continue from your dashboard.',
    points: [
      'Open a job detail page to review full role context.',
      'Submit your application directly from CVision.',
      'Track your progress from the jobs and profile experiences.',
    ],
  },
]

const titleElement = document.querySelector('#onboarding-step-title')
const badgeElement = document.querySelector('#onboarding-step-badge')
const descriptionElement = document.querySelector('#onboarding-step-description')
const pointsElement = document.querySelector('#onboarding-step-points')
const progressElement = document.querySelector('#onboarding-progress')
const progressFillElement = document.querySelector('#onboarding-progress-fill')
const indicatorsElement = document.querySelector('#onboarding-step-indicators')
const previousButton = document.querySelector('#onboarding-prev')
const nextButton = document.querySelector('#onboarding-next')
const skipButton = document.querySelector('#onboarding-skip')

let currentStep = 0
let activeUserId = 'anonymous'

function buildStepIndicators() {
  if (!indicatorsElement) {
    return
  }

  indicatorsElement.innerHTML = ''

  steps.forEach((step, index) => {
    const indicator = document.createElement('span')
    indicator.className =
      'rounded-full border border-slate-700 bg-slate-900/70 px-3 py-1 text-xs tracking-wide text-slate-300'
    indicator.textContent = `${index + 1}. ${step.badge}`
    indicator.setAttribute('data-step-index', String(index))
    indicatorsElement.appendChild(indicator)
  })
}

function updateStepIndicators() {
  if (!indicatorsElement) {
    return
  }

  indicatorsElement.querySelectorAll('[data-step-index]').forEach((item) => {
    const stepIndex = Number(item.getAttribute('data-step-index'))
    const isActive = stepIndex === currentStep

    item.classList.toggle('border-emerald-500/60', isActive)
    item.classList.toggle('text-emerald-200', isActive)
    item.classList.toggle('bg-emerald-500/10', isActive)
    item.classList.toggle('border-slate-700', !isActive)
    item.classList.toggle('text-slate-300', !isActive)
    item.classList.toggle('bg-slate-900/70', !isActive)
  })
}

function renderStep() {
  const step = steps[currentStep]
  const completionRatio = (currentStep + 1) / steps.length

  badgeElement.textContent = step.badge
  titleElement.textContent = step.title
  descriptionElement.textContent = step.description
  progressElement.textContent = `Step ${currentStep + 1} of ${steps.length}`

  pointsElement.innerHTML = ''
  step.points.forEach((point) => {
    const pointItem = document.createElement('li')
    pointItem.className = 'flex items-start gap-2'
    pointItem.innerHTML = `
      <span class="mt-1 h-2 w-2 rounded-full bg-emerald-400"></span>
      <span>${point}</span>
    `
    pointsElement.appendChild(pointItem)
  })

  progressFillElement.style.width = `${Math.max(5, Math.round(completionRatio * 100))}%`
  updateStepIndicators()

  previousButton.disabled = currentStep === 0
  nextButton.textContent = currentStep === steps.length - 1 ? 'Finish' : 'Next'

  setOnboardingProgress(activeUserId, currentStep, steps.length)
}

function finishOnboarding() {
  markOnboardingCompleted(activeUserId)
  window.location.assign('/jobs.html')
}

async function initializeOnboarding() {
  const { data } = await getSession()
  const sessionUserId = data?.session?.user?.id

  if (!sessionUserId) {
    window.location.assign('/login.html?next=%2Fonboarding.html')
    return
  }

  activeUserId = sessionUserId

  if (!isOnboardingRequired(activeUserId) || hasCompletedOnboarding(activeUserId)) {
    window.location.assign('/jobs.html')
    return
  }

  buildStepIndicators()
  currentStep = Math.min(steps.length - 1, getOnboardingProgress(activeUserId))
  renderStep()
}

previousButton.addEventListener('click', () => {
  if (currentStep > 0) {
    currentStep -= 1
    renderStep()
  }
})

nextButton.addEventListener('click', () => {
  if (currentStep === steps.length - 1) {
    finishOnboarding()
    return
  }

  currentStep += 1
  renderStep()
})

skipButton.addEventListener('click', finishOnboarding)

void initializeOnboarding()
