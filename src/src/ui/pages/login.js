import '../../style.css'
import { getAuthErrorMessage, signIn, getCurrentRole, logout } from '../../auth/auth-service'
import { hasCompletedOnboarding, isOnboardingRequired } from '../onboarding-state'

const form = document.querySelector('#login-form')
const submitButton = document.querySelector('#login-submit')
const feedback = document.querySelector('#login-feedback')
const url = new URL(window.location.href)

function resolveSafeNextPath() {
  const rawNextPath = String(url.searchParams.get('next') || '').trim()

  if (!rawNextPath || !rawNextPath.startsWith('/')) {
    return null
  }

  // Avoid redirect loops to guest-only auth pages.
  if (rawNextPath.startsWith('/login.html') || rawNextPath.startsWith('/signup.html')) {
    return null
  }

  // Standard login must never route into admin area.
  if (rawNextPath === '/admin' || rawNextPath.startsWith('/admin/')) {
    return null
  }

  return rawNextPath
}

function setBusyState(isBusy) {
  submitButton.disabled = isBusy
  submitButton.textContent = isBusy ? 'Logging in...' : 'Login'
}

function showFeedback(message) {
  feedback.classList.remove('hidden')
  feedback.textContent = message
}

function clearFeedback() {
  feedback.classList.add('hidden')
  feedback.textContent = ''
}

function validatePayload({ email, password }) {
  if (!email || !password) {
    return 'Email and password are required.'
  }

  if (password.length < 6) {
    return 'Password must be at least 6 characters long.'
  }

  return null
}

form.addEventListener('submit', async (event) => {
  event.preventDefault()
  clearFeedback()

  const formData = new FormData(form)
  const payload = {
    email: String(formData.get('email') || '').trim(),
    password: String(formData.get('password') || ''),
  }

  const validationError = validatePayload(payload)
  if (validationError) {
    showFeedback(validationError)
    return
  }

  setBusyState(true)

  try {
    const { data, error } = await signIn(payload)

    if (error) {
      showFeedback(getAuthErrorMessage(error, 'login'))
      return
    }

    const userId = data?.session?.user?.id || data?.user?.id

    const { data: roleData, error: roleError } = await getCurrentRole(userId)

    if (roleError) {
      await logout()
      showFeedback('Unable to verify account role for this portal. Please try again.')
      return
    }

    if (roleData && roleData.role === 'admin') {
      await logout()
      showFeedback('Admin accounts are not allowed here. Please use the admin login page.')
      return
    }

    if (userId && isOnboardingRequired(userId) && !hasCompletedOnboarding(userId)) {
      window.location.assign('/onboarding.html')
      return
    }

    const nextPath = resolveSafeNextPath()
    window.location.assign(nextPath || '/jobs.html')
  } catch (error) {
    showFeedback(getAuthErrorMessage(error, 'login'))
  } finally {
    setBusyState(false)
  }
})
