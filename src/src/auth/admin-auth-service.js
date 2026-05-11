import {
  bindLogoutAction as bindLogoutActionBase,
  getAuthErrorMessage,
  getCurrentRole as getCurrentRoleBase,
  getSession as getSessionBase,
  logout as logoutBase,
  signIn as signInBase,
  signOut as signOutBase,
  signUp as signUpBase,
  subscribeToAuthChanges as subscribeToAuthChangesBase,
} from './auth-service'
import { getSupabaseClientForPortal } from '../lib/supabaseClient'

const ADMIN_PORTAL = 'admin'

export const supabase = getSupabaseClientForPortal(ADMIN_PORTAL)

export function signUp(payload = {}) {
  return signUpBase(payload, { portal: ADMIN_PORTAL })
}

export function signIn(payload = {}) {
  return signInBase(payload, { portal: ADMIN_PORTAL })
}

export function logout(payload = {}) {
  return logoutBase(payload, { portal: ADMIN_PORTAL })
}

export function signOut(payload = {}) {
  return signOutBase(payload, { portal: ADMIN_PORTAL })
}

export function getSession() {
  return getSessionBase({ portal: ADMIN_PORTAL })
}

export function getCurrentRole(userId = null) {
  return getCurrentRoleBase(userId, { portal: ADMIN_PORTAL })
}

export function subscribeToAuthChanges() {
  return subscribeToAuthChangesBase({ portal: ADMIN_PORTAL })
}

export function bindLogoutAction({ button, redirectTo = '/admin-login.html' } = {}) {
  return bindLogoutActionBase({
    button,
    redirectTo,
    portal: ADMIN_PORTAL,
  })
}

export { getAuthErrorMessage }

export default {
  signUp,
  signIn,
  logout,
  signOut,
  getSession,
  getCurrentRole,
  subscribeToAuthChanges,
  bindLogoutAction,
  getAuthErrorMessage,
  supabase,
}
