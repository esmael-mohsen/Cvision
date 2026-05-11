import { supabaseClientPortal as supabase } from '../lib/supabaseClient'

export async function signUpWithPassword(email, password) {
  return supabase.auth.signUp({ email, password })
}

export async function signInWithPassword(email, password) {
  return supabase.auth.signInWithPassword({ email, password })
}

export async function signOut() {
  return supabase.auth.signOut()
}

export async function getCurrentSession() {
  return supabase.auth.getSession()
}

export async function fetchJobs() {
  return supabase
    .from('jobs')
    .select('*')
    .order('created_at', { ascending: false })
}

export async function fetchApplicationsByUser(userId) {
  return supabase
    .from('job_applications')
    .select('*')
    .eq('user_id', userId)
    .order('applied_at', { ascending: false })
}

export async function uploadResumeFile(userId, applicationId, file) {
  const filePath = `${userId}/${applicationId}_${file.name}`

  const uploadResult = await supabase.storage
    .from('resumes')
    .upload(filePath, file, { upsert: false })

  return {
    ...uploadResult,
    filePath,
  }
}
