import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY
const configErrorMessage =
  'Missing Supabase environment values. Set SUPABASE_URL and SUPABASE_ANON_KEY in .env'
const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

const DEFAULT_PORTAL = 'client'
const PORTAL_STORAGE_KEYS = {
  client: 'cvision.auth.client.session',
  admin: 'cvision.auth.admin.session',
}

const portalClientCache = new Map()

function throwConfigError() {
  throw new Error(configErrorMessage)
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

export function resolveSupabasePortal(portal = null) {
  if (portal) {
    return normalizePortal(portal)
  }

  if (typeof window !== 'undefined') {
    return detectPortalFromPathname(window.location.pathname)
  }

  return DEFAULT_PORTAL
}

const missingSupabaseClient = {
  auth: {
    signUp: throwConfigError,
    signInWithPassword: throwConfigError,
    signOut: throwConfigError,
    getSession: throwConfigError,
    onAuthStateChange: throwConfigError,
  },
  rpc: throwConfigError,
  from: throwConfigError,
}

function createPortalClient(portal) {
  if (!isSupabaseConfigured) {
    return missingSupabaseClient
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      storageKey: PORTAL_STORAGE_KEYS[portal],
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  })
}

export function getSupabaseClientForPortal(portal = null) {
  const resolvedPortal = resolveSupabasePortal(portal)
  if (!portalClientCache.has(resolvedPortal)) {
    portalClientCache.set(resolvedPortal, createPortalClient(resolvedPortal))
  }

  return portalClientCache.get(resolvedPortal)
}

export const supabaseClientPortal = getSupabaseClientForPortal('client')
export const supabaseAdminPortal = getSupabaseClientForPortal('admin')

export const supabase = getSupabaseClientForPortal()

export { isSupabaseConfigured, configErrorMessage as supabaseConfigError }

export function getSupabaseHost() {
  if (!isSupabaseConfigured) {
    return 'missing-supabase-config'
  }

  try {
    return new URL(supabaseUrl).host
  } catch {
    return 'invalid-supabase-url'
  }
}
