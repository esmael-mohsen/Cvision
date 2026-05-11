const DEFAULT_PORTAL = 'client'
const SESSION_STORAGE_KEY_BY_PORTAL = {
  client: 'cvision.auth.state.client',
  admin: 'cvision.auth.state.admin',
}

const defaultSessionState = Object.freeze({
  status: 'anonymous',
  session: null,
  user: null,
  role: null,
  isHydrated: false,
  updatedAt: null,
})

const listenersByPortal = {
  client: new Set(),
  admin: new Set(),
}

function normalizePortal(value) {
  const normalizedValue = String(value || '').trim().toLowerCase()
  if (normalizedValue === 'admin') {
    return 'admin'
  }

  return DEFAULT_PORTAL
}

function detectPortalFromPathname(pathname = '') {
  const normalizedPathname = String(pathname || '').trim().toLowerCase()
  if (!normalizedPathname) {
    return DEFAULT_PORTAL
  }

  if (normalizedPathname.startsWith('/admin')) {
    return 'admin'
  }

  return DEFAULT_PORTAL
}

export function resolveSessionPortal(portal = null) {
  if (portal) {
    return normalizePortal(portal)
  }

  if (typeof window !== 'undefined') {
    return detectPortalFromPathname(window.location.pathname)
  }

  return DEFAULT_PORTAL
}

function getStorageKeyForPortal(portal) {
  return SESSION_STORAGE_KEY_BY_PORTAL[portal]
}

function buildSafeSessionState(candidate = {}) {
  return {
    status: candidate.status ?? defaultSessionState.status,
    session: candidate.session ?? null,
    user: candidate.user ?? candidate.session?.user ?? null,
    role: candidate.role ?? null,
    isHydrated: candidate.isHydrated ?? false,
    updatedAt: candidate.updatedAt ?? null,
  }
}

function hydrateSessionState(portal) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...defaultSessionState }
  }

  try {
    const rawState = window.localStorage.getItem(getStorageKeyForPortal(portal))
    if (!rawState) {
      return { ...defaultSessionState }
    }

    return buildSafeSessionState({
      ...defaultSessionState,
      ...JSON.parse(rawState),
      isHydrated: true,
    })
  } catch {
    return { ...defaultSessionState }
  }
}

function persistSessionState(nextState, portal) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return
  }

  try {
    window.localStorage.setItem(
      getStorageKeyForPortal(portal),
      JSON.stringify({
        status: nextState.status,
        session: nextState.session,
        user: nextState.user,
        role: nextState.role,
        isHydrated: nextState.isHydrated,
        updatedAt: nextState.updatedAt,
      }),
    )
  } catch {
    // Storage write failures should not break auth flow.
  }
}

function emitSessionChange(portal) {
  const snapshot = getSessionState({ portal })
  listenersByPortal[portal].forEach((listener) => {
    listener(snapshot)
  })
}

const sessionStateByPortal = {
  client: hydrateSessionState('client'),
  admin: hydrateSessionState('admin'),
}

export function getSessionState(options = {}) {
  const portal = resolveSessionPortal(options.portal)
  return { ...sessionStateByPortal[portal] }
}

export function setSessionState(nextStateOrUpdater, options = {}) {
  const portal = resolveSessionPortal(options.portal)
  const baseState = getSessionState({ portal })
  const nextState =
    typeof nextStateOrUpdater === 'function'
      ? nextStateOrUpdater(baseState)
      : nextStateOrUpdater

  sessionStateByPortal[portal] = buildSafeSessionState({
    ...baseState,
    ...nextState,
    isHydrated: true,
    updatedAt: new Date().toISOString(),
  })

  persistSessionState(sessionStateByPortal[portal], portal)
  emitSessionChange(portal)

  return getSessionState({ portal })
}

export function setSession(session, options = {}) {
  return setSessionState({
    status: session ? 'authenticated' : 'anonymous',
    session: session ?? null,
    user: session?.user ?? null,
  }, options)
}

export function setRole(role, options = {}) {
  return setSessionState({
    role: role ?? null,
  }, options)
}

export function markSessionHydrated(options = {}) {
  return setSessionState({
    isHydrated: true,
  }, options)
}

export function resetSessionState(options = {}) {
  const portal = resolveSessionPortal(options.portal)

  sessionStateByPortal[portal] = buildSafeSessionState({
    ...defaultSessionState,
    status: 'anonymous',
    isHydrated: true,
    updatedAt: new Date().toISOString(),
  })

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(getStorageKeyForPortal(portal))
    } catch {
      // Storage cleanup failures should not break auth flow.
    }
  }

  emitSessionChange(portal)
  return getSessionState({ portal })
}

export function isAuthenticated(options = {}) {
  const portal = resolveSessionPortal(options.portal)
  return Boolean(sessionStateByPortal[portal]?.session)
}

export function subscribeToSession(listener, options = {}) {
  if (typeof listener !== 'function') {
    throw new Error('listener must be a function')
  }

  const { emitCurrent = false } = options
  const portal = resolveSessionPortal(options.portal)

  listenersByPortal[portal].add(listener)

  if (emitCurrent) {
    listener(getSessionState({ portal }))
  }

  return () => {
    listenersByPortal[portal].delete(listener)
  }
}
