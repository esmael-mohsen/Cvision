import { supabase } from '../lib/supabaseClient'

function toSafeText(value) {
  return String(value ?? '').trim()
}

function toSafeRole(value) {
  const normalized = toSafeText(value).toLowerCase()
  if (!normalized) {
    return null
  }

  if (normalized === 'admin' || normalized === 'user' || normalized === 'anonymous') {
    return normalized
  }

  return normalized
}

export async function appendAuditLog({
  action,
  targetType = 'system',
  targetId = null,
  details = {},
  actorId = null,
  actorRole = null,
} = {}) {
  const normalizedAction = toSafeText(action)
  if (!normalizedAction) {
    return { data: null, error: new Error('action is required') }
  }

  const payload = {
    p_action: normalizedAction,
    p_target_type: toSafeText(targetType) || 'system',
    p_target_id: targetId || null,
    p_details: details && typeof details === 'object' ? details : {},
    p_actor_id: actorId || null,
    p_actor_role: toSafeRole(actorRole),
  }

  try {
    const { data, error } = await supabase.rpc('append_audit_log', payload)
    if (error) {
      console.warn('appendAuditLog failed:', error)
    }
    return { data, error }
  } catch (error) {
    console.warn('appendAuditLog failed:', error)
    return { data: null, error }
  }
}

export async function logLoginSuccess({ userId = null, email = null, source = 'web' } = {}) {
  return appendAuditLog({
    action: 'LOGIN_SUCCESS_CLIENT',
    targetType: 'auth_user',
    targetId: userId,
    details: {
      email,
      source,
    },
    actorId: userId,
  })
}

export async function logLoginFailure({ email = null, reason = null, source = 'web' } = {}) {
  return appendAuditLog({
    action: 'LOGIN_FAILURE',
    targetType: 'auth_user',
    details: {
      email,
      reason,
      source,
    },
    actorRole: 'anonymous',
  })
}

export async function logUnauthorizedAccessAttempt({ pathname, role = null, requiredRole = null } = {}) {
  return appendAuditLog({
    action: 'UNAUTHORIZED_ACCESS_ATTEMPT',
    targetType: 'route',
    details: {
      pathname,
      role,
      required_role: requiredRole,
    },
    actorRole: role || 'anonymous',
  })
}

export async function logAiAnalysisViewed({ applicationId, jobId = null, candidateId = null } = {}) {
  return appendAuditLog({
    action: 'AI_ANALYSIS_VIEWED',
    targetType: 'job_application',
    targetId: applicationId || null,
    details: {
      job_id: jobId,
      candidate_id: candidateId,
    },
  })
}

export default {
  appendAuditLog,
  logLoginSuccess,
  logLoginFailure,
  logUnauthorizedAccessAttempt,
  logAiAnalysisViewed,
}
