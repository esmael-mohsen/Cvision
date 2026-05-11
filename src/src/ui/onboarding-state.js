const ONBOARDING_COMPLETED_PREFIX = 'cvision.onboarding.completed'
const ONBOARDING_PROGRESS_PREFIX = 'cvision.onboarding.progress'
const ONBOARDING_REQUIRED_PREFIX = 'cvision.onboarding.required'

function canUseStorage() {
  return typeof window !== 'undefined' && Boolean(window.localStorage)
}

function getStorageKey(prefix, userId) {
  const normalizedUserId = String(userId || 'anonymous').trim() || 'anonymous'
  return `${prefix}:${normalizedUserId}`
}

function readJson(key) {
  if (!canUseStorage()) {
    return null
  }

  try {
    const rawValue = window.localStorage.getItem(key)
    if (!rawValue) {
      return null
    }

    return JSON.parse(rawValue)
  } catch {
    return null
  }
}

function writeJson(key, payload) {
  if (!canUseStorage()) {
    return
  }

  try {
    window.localStorage.setItem(key, JSON.stringify(payload))
  } catch {
    // Storage write failures should not block onboarding flow.
  }
}

function removeStorageItem(key) {
  if (!canUseStorage()) {
    return
  }

  try {
    window.localStorage.removeItem(key)
  } catch {
    // Storage cleanup failures should not block onboarding flow.
  }
}

export function hasCompletedOnboarding(userId) {
  const payload = readJson(getStorageKey(ONBOARDING_COMPLETED_PREFIX, userId))
  return Boolean(payload?.completed)
}

export function getOnboardingProgress(userId) {
  const payload = readJson(getStorageKey(ONBOARDING_PROGRESS_PREFIX, userId))
  if (!payload || !Number.isInteger(payload.stepIndex)) {
    return 0
  }

  return Math.max(0, payload.stepIndex)
}

export function setOnboardingProgress(userId, stepIndex, totalSteps) {
  writeJson(getStorageKey(ONBOARDING_PROGRESS_PREFIX, userId), {
    stepIndex: Math.max(0, Number(stepIndex) || 0),
    totalSteps: Math.max(1, Number(totalSteps) || 1),
    updatedAt: new Date().toISOString(),
  })
}

export function clearOnboardingProgress(userId) {
  removeStorageItem(getStorageKey(ONBOARDING_PROGRESS_PREFIX, userId))
}

export function isOnboardingRequired(userId) {
  if (hasCompletedOnboarding(userId)) {
    return false
  }

  const payload = readJson(getStorageKey(ONBOARDING_REQUIRED_PREFIX, userId))

  // Onboarding is required by default until a user completes it.
  if (!payload) {
    return true
  }

  return Boolean(payload?.required)
}

export function requireOnboarding(userId) {
  writeJson(getStorageKey(ONBOARDING_REQUIRED_PREFIX, userId), {
    required: true,
    requestedAt: new Date().toISOString(),
  })

  removeStorageItem(getStorageKey(ONBOARDING_COMPLETED_PREFIX, userId))
  clearOnboardingProgress(userId)
}

export function resetOnboardingState(userId) {
  requireOnboarding(userId)
}

export function markOnboardingCompleted(userId) {
  writeJson(getStorageKey(ONBOARDING_COMPLETED_PREFIX, userId), {
    completed: true,
    completedAt: new Date().toISOString(),
  })

  removeStorageItem(getStorageKey(ONBOARDING_REQUIRED_PREFIX, userId))
  clearOnboardingProgress(userId)
}
