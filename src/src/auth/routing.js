import { getSessionState, subscribeToSession } from './session'
import { resolveGuardRedirect } from '../ui/components/guard'

const routes = new Map()

let guardResolver = null
let fallbackRoute = '/index.html'
let notFoundHandler = null
let unresolvedRouteMode = 'redirect'
let notFoundContainerSelector = '#app'
let isRouterInitialized = false
let unsubscribeFromSession = null
let popstateHandler = null

function renderDefaultNotFound(pathname) {
  if (typeof document === 'undefined') {
    return
  }

  const container = document.querySelector(notFoundContainerSelector)
  if (!container) {
    return
  }

  container.innerHTML = `
    <section class="min-h-screen bg-slate-950 text-slate-100 grid place-items-center p-6">
      <div class="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900/85 p-8 text-center shadow-2xl">
        <p class="text-xs uppercase tracking-widest text-amber-300">404</p>
        <h1 class="mt-2 text-3xl font-semibold">Page not found</h1>
        <p class="mt-3 text-sm text-slate-300">No route was found for <span class="font-mono text-cyan-300">${pathname}</span>.</p>
        <a href="${fallbackRoute}" class="mt-6 inline-block rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400">Go home</a>
      </div>
    </section>
  `
}

function normalizePathname(pathname) {
  const inputPathname = pathname || '/'

  let normalizedPath = inputPathname
  if (typeof window !== 'undefined') {
    try {
      normalizedPath = new URL(inputPathname, window.location.origin).pathname
    } catch {
      normalizedPath = inputPathname
    }
  }

  if (!normalizedPath.startsWith('/')) {
    normalizedPath = `/${normalizedPath}`
  }

  if (normalizedPath.length > 1 && normalizedPath.endsWith('/')) {
    return normalizedPath.slice(0, -1)
  }

  return normalizedPath
}

function isAccessAllowed(access, sessionState) {
  const hasSession = Boolean(sessionState.session)

  switch (access) {
    case 'guest':
      return !hasSession
    case 'authenticated':
      return hasSession
    case 'admin':
      return hasSession && sessionState.role === 'admin'
    case 'user':
      return hasSession && sessionState.role === 'user'
    case 'public':
    default:
      return true
  }
}

function getUnauthorizedRedirect(access, sessionState) {
  const hasSession = Boolean(sessionState.session)

  if (access === 'admin') {
    return hasSession ? fallbackRoute : '/login.html'
  }

  if (access === 'authenticated' || access === 'user') {
    return '/login.html'
  }

  if (access === 'guest' && hasSession) {
    return sessionState.role === 'admin' ? '/admin-login.html' : fallbackRoute
  }

  return fallbackRoute
}

export function registerRoute(pathname, routeConfigOrHandler) {
  const normalizedPath = normalizePathname(pathname)

  if (typeof routeConfigOrHandler === 'function') {
    routes.set(normalizedPath, {
      handler: routeConfigOrHandler,
      access: 'public',
    })
    return
  }

  routes.set(normalizedPath, {
    handler: routeConfigOrHandler?.handler ?? null,
    access: routeConfigOrHandler?.access ?? 'public',
  })
}

export function setFallbackRoute(pathname) {
  fallbackRoute = normalizePathname(pathname)
}

export function setUnresolvedRouteMode(mode = 'redirect') {
  unresolvedRouteMode = mode === '404' ? '404' : 'redirect'
}

export function setNotFoundContainerSelector(selector = '#app') {
  notFoundContainerSelector = selector
}

export function setNotFoundHandler(handler) {
  notFoundHandler = handler
}

export function setGuardResolver(resolver) {
  guardResolver = resolver
}

export function navigateTo(pathname, options = {}) {
  const { replace = false } = options
  const normalizedPath = normalizePathname(pathname)

  if (replace) {
    window.history.replaceState({}, '', normalizedPath)
  } else {
    window.history.pushState({}, '', normalizedPath)
  }

  return resolveRoute(normalizedPath)
}

export function resolveRoute(pathname = window.location.pathname, context = {}) {
  const normalizedPath = normalizePathname(pathname)
  const sessionState = getSessionState()

  const guardRedirectPath = resolveGuardRedirect({
    pathname: normalizedPath,
    sessionState,
    loginPath: '/login.html',
    homePath: fallbackRoute,
  })

  if (guardRedirectPath && guardRedirectPath !== normalizedPath) {
    return navigateTo(guardRedirectPath, { replace: true })
  }

  if (guardResolver) {
    const customRedirect = guardResolver(normalizedPath, sessionState)
    if (customRedirect && customRedirect !== normalizedPath) {
      return navigateTo(customRedirect, { replace: true })
    }
  }

  const route = routes.get(normalizedPath)
  if (!route) {
    if (notFoundHandler) {
      notFoundHandler({
        pathname: normalizedPath,
        sessionState,
      })
      return normalizedPath
    }

    if (unresolvedRouteMode === '404') {
      renderDefaultNotFound(normalizedPath)
      return normalizedPath
    }

    if (fallbackRoute && fallbackRoute !== normalizedPath) {
      return navigateTo(fallbackRoute, { replace: true })
    }

    return normalizedPath
  }

  if (!isAccessAllowed(route.access, sessionState)) {
    const redirectPath = getUnauthorizedRedirect(route.access, sessionState)
    if (redirectPath && redirectPath !== normalizedPath) {
      return navigateTo(redirectPath, { replace: true })
    }
  }

  if (route.handler) {
    route.handler({
      pathname: normalizedPath,
      sessionState,
      ...context,
    })
  }

  return normalizedPath
}

export function initRouter(options = {}) {
  const { syncOnSessionChange = true } = options

  if (isRouterInitialized) {
    return
  }

  popstateHandler = () => {
    resolveRoute(window.location.pathname)
  }

  window.addEventListener('popstate', popstateHandler)

  if (syncOnSessionChange) {
    unsubscribeFromSession = subscribeToSession(
      () => {
        resolveRoute(window.location.pathname)
      },
      { emitCurrent: false },
    )
  }

  isRouterInitialized = true
}

export function destroyRouter() {
  if (!isRouterInitialized) {
    return
  }

  if (popstateHandler) {
    window.removeEventListener('popstate', popstateHandler)
  }

  if (unsubscribeFromSession) {
    unsubscribeFromSession()
  }

  popstateHandler = null
  unsubscribeFromSession = null
  isRouterInitialized = false
}
