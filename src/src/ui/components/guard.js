const GUEST_ONLY_ROUTES = new Set(['/login.html', '/signup.html'])

const APPLICANT_PROTECTED_ROUTES = new Set([
  '/onboarding.html',
  '/jobs.html',
  '/job-details.html',
  '/apply.html',
  '/applications.html',
  '/profile.html',
])

const APPLICANT_PROTECTED_PREFIXES = ['/onboarding/', '/jobs/', '/job-details/', '/apply/', '/applications/', '/profile/']

const ADMIN_ROUTE_PREFIXES = ['/admin', '/admin/']

function normalizePathname(pathname) {
  const inputPathname = pathname || '/'

  if (inputPathname.length > 1 && inputPathname.endsWith('/')) {
    return inputPathname.slice(0, -1)
  }

  return inputPathname
}

export function isAuthenticated(sessionState) {
  return Boolean(sessionState?.session)
}

export function hasRole(sessionState, expectedRole) {
  return sessionState?.role === expectedRole
}

export function isAdminRoute(pathname) {
  const normalizedPath = normalizePathname(pathname)

  return ADMIN_ROUTE_PREFIXES.some((prefix) => {
    if (prefix === '/admin') {
      return normalizedPath === '/admin' || normalizedPath.startsWith('/admin/')
    }

    return normalizedPath.startsWith(prefix)
  })
}

export function isApplicantProtectedRoute(pathname) {
  const normalizedPath = normalizePathname(pathname)

  if (APPLICANT_PROTECTED_ROUTES.has(normalizedPath)) {
    return true
  }

  return APPLICANT_PROTECTED_PREFIXES.some((prefix) => normalizedPath.startsWith(prefix))
}

export function resolveGuardRedirect({
  pathname,
  sessionState,
  loginPath = '/login.html',
  homePath = '/index.html',
}) {
  const normalizedPath = normalizePathname(pathname)
  const authenticated = isAuthenticated(sessionState)

  // Unauthenticated users are redirected only for protected applicant routes.
  if (isApplicantProtectedRoute(normalizedPath) && !authenticated) {
    return loginPath
  }

  // T016: standard users attempting admin routes are redirected to home.
  if (isAdminRoute(normalizedPath)) {
    if (!authenticated) {
      return loginPath
    }

    if (!hasRole(sessionState, 'admin')) {
      return homePath
    }
  }

  if (GUEST_ONLY_ROUTES.has(normalizedPath) && authenticated) {
    return homePath
  }

  return null
}

export function canAccessRoute({ pathname, sessionState, roleRequired = null }) {
  const normalizedPath = normalizePathname(pathname)

  if (!isAuthenticated(sessionState)) {
    return !isApplicantProtectedRoute(normalizedPath) && !isAdminRoute(normalizedPath)
  }

  if (GUEST_ONLY_ROUTES.has(normalizedPath)) {
    return false
  }

  if (isAdminRoute(normalizedPath)) {
    return hasRole(sessionState, 'admin')
  }

  if (roleRequired) {
    return hasRole(sessionState, roleRequired)
  }

  return true
}
