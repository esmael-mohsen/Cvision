import { getSupabaseClientForPortal } from '../lib/supabaseClient'
import { logLoginFailure, logLoginSuccess } from '../services/auditService'
import { markSessionHydrated, resetSessionState, resolveSessionPortal, setRole, setSession } from './session'

function resolvePortal(portal = null) {
  return resolveSessionPortal(portal)
}

function getAuthClient(portal = null) {
  return getSupabaseClientForPortal(resolvePortal(portal))
}

function resolveRedirectUrl(redirectPath) {
  if (!redirectPath || typeof window === 'undefined') {
    return undefined
  }

  try {
    return new URL(redirectPath, window.location.origin).toString()
  } catch {
    return undefined
  }
}

function normalizeAuthErrorCode(error) {
  return String(error?.code || '').toLowerCase()
}

function normalizeAuthErrorText(error) {
  return String(error?.message || '').toLowerCase()
}

export function getAuthErrorMessage(error, context = 'generic') {
  const code = normalizeAuthErrorCode(error)
  const text = normalizeAuthErrorText(error)

  if (text.includes('missing supabase environment values')) {
    return 'App configuration is incomplete. Please set SUPABASE_URL and SUPABASE_ANON_KEY.'
  }

  if (code === 'email_not_confirmed' || text.includes('email not confirmed')) {
    return 'Please verify your email before logging in. Check your inbox for the confirmation link.'
  }

  if (code === 'invalid_credentials' || text.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please try again.'
  }

  if (code === 'user_already_exists' || text.includes('already registered')) {
    return 'An account with this email already exists. Try logging in or verify your email.'
  }

  if (code === 'over_email_send_rate_limit' || text.includes('rate limit')) {
    return 'Too many signup attempts in a short time. Please wait and try again later.'
  }

  if (code === 'email_address_invalid' || text.includes('email address')) {
    return 'Please enter a valid email address and try again.'
  }

  if (code === 'weak_password' || text.includes('password should')) {
    return 'Password is too weak. Use a stronger password with at least 6 characters.'
  }

  if (text.includes('network') || text.includes('fetch') || text.includes('timeout')) {
    return 'Network issue detected. Please check your connection and try again.'
  }

  if (context === 'signup') {
    return 'Signup failed. Please review your details and try again.'
  }

  if (context === 'login') {
    return 'Login failed. Please verify your credentials and try again.'
  }

  return 'Authentication request failed. Please try again.'
}

export async function signUp(payload = {}, options = {}) {
  const portal = resolvePortal(options.portal)
  const supabase = getAuthClient(portal)
  const {
    email,
    password,
    fullName = null,
    redirectTo = '/verify.html',
  } = payload

  if (!email || !password) {
    throw new Error('email and password are required')
  }

  const emailRedirectTo = resolveRedirectUrl(redirectTo)

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      ...(emailRedirectTo ? { emailRedirectTo } : {}),
      data: {
        full_name: fullName,
      },
    },
  })

  if (error) {
    return { data: null, error }
  }

  if (data?.session) {
    setSession(data.session, { portal })
  } else {
    markSessionHydrated({ portal })
  }

  return { data, error: null }
}

export async function signIn(payload = {}, options = {}) {
  const portal = resolvePortal(options.portal)
  const supabase = getAuthClient(portal)
  const { email, password } = payload

  if (!email || !password) {
    throw new Error('email and password are required')
  }

  const result = await supabase.auth.signInWithPassword({ email, password })

  if (result.error) {
    await logLoginFailure({
      email,
      reason: result.error.message,
    })
    resetSessionState({ portal })
    return result
  }

  setSession(result.data.session, { portal })

  const signedInUserId = result.data.user?.id ?? result.data.session?.user?.id ?? null

  await logLoginSuccess({
    userId: signedInUserId,
    email,
  })

  const roleResult = await getCurrentRole(signedInUserId, { portal })
  if (!roleResult.error) {
    setRole(roleResult.data.role, { portal })
  }

  return result
}

export async function logout(payload = {}, options = {}) {
  const portal = resolvePortal(options.portal)
  const supabase = getAuthClient(portal)
  const { redirectTo = null } = payload

  const result = await supabase.auth.signOut()
  resetSessionState({ portal })

  if (!result.error && redirectTo && typeof window !== 'undefined') {
    window.location.assign(redirectTo)
  }

  return result
}

export async function signOut(payload = {}, options = {}) {
  return logout(payload, options)
}

export async function getSession(options = {}) {
  const portal = resolvePortal(options.portal)
  const supabase = getAuthClient(portal)
  const result = await supabase.auth.getSession()

  if (result.error) {
    return result
  }

  const activeSession = result.data?.session ?? null
  if (!activeSession) {
    resetSessionState({ portal })
    return result
  }

  setSession(activeSession, { portal })

  const roleResult = await getCurrentRole(activeSession.user?.id, { portal })
  if (!roleResult.error) {
    setRole(roleResult.data.role, { portal })
  }

  return result
}

export async function getCurrentRole(userId = null, options = {}) {
  const portal = resolvePortal(options.portal)
  const supabase = getAuthClient(portal)
  let targetUserId = userId

  if (!targetUserId) {
    const { data, error } = await supabase.auth.getSession()
    if (error) {
      return { data: { role: null }, error }
    }

    targetUserId = data?.session?.user?.id ?? null
  }

  if (!targetUserId) {
    return { data: { role: null }, error: null }
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', targetUserId)
    .maybeSingle()

  if (error) {
    return { data: { role: null }, error }
  }

  return {
    data: {
      role: data?.role ?? null,
    },
    error: null,
  }
}

export function subscribeToAuthChanges(options = {}) {
  const portal = resolvePortal(options.portal)
  const supabase = getAuthClient(portal)
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    if (!session) {
      resetSessionState({ portal })
      return
    }

    setSession(session, { portal })

    getCurrentRole(session.user?.id, { portal })
      .then(({ data: roleData }) => {
        setRole(roleData.role, { portal })
      })
      .catch(() => {
        setRole(null, { portal })
      })
  })

  return data.subscription
}

export function bindLogoutAction({ button, redirectTo = '/login.html', portal = null } = {}) {
  if (!button) {
    return () => {}
  }

  const resolvedPortal = resolvePortal(portal)

  const onClick = async () => {
    button.disabled = true

    try {
      const { error } = await logout({ redirectTo }, { portal: resolvedPortal })
      if (error) {
        button.disabled = false
      }
    } catch {
      button.disabled = false
    }
  }

  button.addEventListener('click', onClick)

  return () => {
    button.removeEventListener('click', onClick)
  }
}

export const authService = {
  signUp,
  signIn,
  signOut,
  logout,
  getSession,
  getCurrentRole,
  getAuthErrorMessage,
  subscribeToAuthChanges,
  bindLogoutAction,
  supabase: getAuthClient(),
}

export default authService
