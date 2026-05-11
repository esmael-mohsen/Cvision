import { getCurrentRole, getSession } from './auth-service'
import { logUnauthorizedAccessAttempt } from '../services/auditService'

function buildNextUrl(pathname, search = '') {
  const normalizedPath = String(pathname || '/').trim() || '/'
  const normalizedSearch = String(search || '')

  return `${normalizedPath}${normalizedSearch}`
}

function normalizePath(pathname) {
  const inputPath = String(pathname || '/').trim() || '/'
  if (!inputPath.startsWith('/')) {
    return `/${inputPath}`
  }

  return inputPath
}

async function resolveSessionContext(portal = null) {
  const { data, error } = await getSession({ portal })
  if (error || !data?.session) {
    return {
      session: null,
      role: null,
      error,
    }
  }

  const session = data.session
  let role = null

  try {
    const roleResult = await getCurrentRole(session.user?.id, { portal })
    role = roleResult?.data?.role || null
  } catch {
    role = null
  }

  return {
    session,
    role,
    error: null,
  }
}

export async function guardRouteAccess({
  pathname = window.location.pathname,
  search = window.location.search,
  portal = null,
  requiredRole = null,
  loginPath = '/login.html',
  unauthorizedPath = '/jobs.html',
  reportUnauthorizedAttempt = true,
} = {}) {
  const normalizedPathname = normalizePath(pathname)

  const context = await resolveSessionContext(portal)
  if (!context.session) {
    if (typeof window !== 'undefined') {
      const nextValue = encodeURIComponent(buildNextUrl(normalizedPathname, search))
      window.location.assign(`${loginPath}?next=${nextValue}`)
    }

    return {
      allowed: false,
      reason: 'unauthenticated',
      ...context,
    }
  }

  if (requiredRole && context.role !== requiredRole) {
    if (reportUnauthorizedAttempt) {
      void logUnauthorizedAccessAttempt({
        pathname: normalizedPathname,
        role: context.role,
        requiredRole,
      })
    }

    if (typeof window !== 'undefined') {
      window.location.assign(unauthorizedPath)
    }

    return {
      allowed: false,
      reason: 'forbidden',
      ...context,
    }
  }

  return {
    allowed: true,
    reason: null,
    ...context,
  }
}

export async function guardAdminRoute(options = {}) {
  return guardRouteAccess({
    portal: 'admin',
    requiredRole: 'admin',
    loginPath: '/admin-login.html',
    unauthorizedPath: '/index.html',
    ...options,
  })
}

export default {
  guardRouteAccess,
  guardAdminRoute,
}
