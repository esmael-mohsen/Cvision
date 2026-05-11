import '../../style.css'
import { getCurrentRole, logout, signIn } from '../../auth/admin-auth-service'

const form = document.querySelector('#admin-login-form')
const submitButton = document.querySelector('#admin-login-submit')
const feedback = document.querySelector('#admin-login-feedback')

function setBusyState(isBusy) {
  submitButton.disabled = isBusy
  submitButton.textContent = isBusy ? 'Verifying admin...' : 'Admin login'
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
      showFeedback(error.message || 'Login failed. Please verify your credentials.')
      return
    }

    const { data: roleData, error: roleError } = await getCurrentRole(data.user?.id)

    if (roleError || roleData.role !== 'admin') {
      showFeedback('Access denied. This account does not have administrator privileges.')

      // Enforce admin-only completion for the admin login flow.
      await logout()
      return
    }

    window.location.assign('/admin-dashboard.html')
  } catch (error) {
    showFeedback(error?.message || 'Unexpected admin login error. Please try again.')
  } finally {
    setBusyState(false)
  }
})
