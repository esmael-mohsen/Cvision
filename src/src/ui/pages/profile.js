import '../../style.css'
import { bindLogoutAction, getCurrentRole, getSession } from '../../auth/auth-service'
import { renderAuthAppBar } from '../components/appbar'

const appBarRoot = document.querySelector('#appbar-root')
const emailElement = document.querySelector('#profile-email')
const roleElement = document.querySelector('#profile-role')
const userIdElement = document.querySelector('#profile-user-id')
const sessionElement = document.querySelector('#profile-session')
const feedbackElement = document.querySelector('#profile-feedback')
const logoutButton = document.querySelector('#profile-logout')

renderAuthAppBar({ container: appBarRoot, active: 'profile' })

function showError(message) {
  feedbackElement.textContent = message
  feedbackElement.classList.remove('hidden')
}

function hideError() {
  feedbackElement.textContent = ''
  feedbackElement.classList.add('hidden')
}

function renderProfile({ email, role, userId, expiresAt }) {
  emailElement.textContent = email || 'Unknown'
  roleElement.textContent = role || 'user'
  userIdElement.textContent = userId || 'Unknown'
  sessionElement.textContent = expiresAt ? `Active until ${new Date(expiresAt).toLocaleString()}` : 'Active'
}

async function initProfilePage() {
  hideError()

  const { data, error } = await getSession()

  if (error) {
    showError('Unable to verify session. Please login again.')
    window.location.assign('/login.html?next=%2Fprofile.html')
    return
  }

  const session = data?.session
  if (!session?.user?.id) {
    window.location.assign('/login.html?next=%2Fprofile.html')
    return
  }

  let role = 'user'

  try {
    const roleResult = await getCurrentRole(session.user.id)
    role = roleResult?.data?.role || role
  } catch {
    // Keep fallback role when role fetch fails.
  }

  renderProfile({
    email: session.user.email,
    role,
    userId: session.user.id,
    expiresAt: session.expires_at ? new Date(session.expires_at * 1000).toISOString() : null,
  })
}

bindLogoutAction({ button: logoutButton, redirectTo: '/index.html' })

void initProfilePage()
