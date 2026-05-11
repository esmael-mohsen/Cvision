import { guardAdminRoute as guardAdminRouteBase, guardRouteAccess as guardRouteAccessBase } from './authGuard'

const ADMIN_PORTAL = 'admin'

export function guardRouteAccess(options = {}) {
  return guardRouteAccessBase({
    portal: ADMIN_PORTAL,
    ...options,
  })
}

export function guardAdminRoute(options = {}) {
  return guardAdminRouteBase({
    portal: ADMIN_PORTAL,
    loginPath: '/admin-login.html',
    unauthorizedPath: '/index.html',
    ...options,
  })
}

export default {
  guardRouteAccess,
  guardAdminRoute,
}
