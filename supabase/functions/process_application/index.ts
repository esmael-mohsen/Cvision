import { AI_API_BASE_URL, USE_MOCK_AI, processAiAnalysis } from "./ai_adapter.ts"

declare const Deno: {
  env: {
    get: (name: string) => string | undefined
  }
  serve: (handler: (request: Request) => Response | Promise<Response>) => void  
}

type ProcessRequest = {
  application_id?: string
  job_id?: string
  user_id?: string
  cv_file_url?: string
}

type JobApplicationRow = {
  id: string
  job_id: string | null
  cv_file_url: string | null
  ai_status: string | null
  ai_analysis: unknown
}

type JobRow = {
  id: string
  title: string | null
  company: string | null
  description: string | null
}

type ResumeFilePayload = {
  filename: string
  contentType: string
  bytes: Uint8Array
}

const supabaseUrl = Deno.env.get("SUPABASE_URL")
const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")        
const requestTimeoutMs = 5000
const storageRequestTimeoutMs = 20000

if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
}

const adminHeaders = {
  apikey: supabaseServiceRoleKey,
  Authorization: `Bearer ${supabaseServiceRoleKey}`,
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  })
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function toErrorMessage(error: unknown): string {
  if (error instanceof DOMException && error.name === "TimeoutError") {
    return "Request timed out while communicating with Supabase REST API"
  }

  if (error instanceof Error) {
    return error.message
  }

  return "Unknown error"
}

function getDelayMs(): number {
  const parsedDelay = Number(Deno.env.get("MOCK_AI_DELAY_MS") || "2500")

  if (!Number.isFinite(parsedDelay)) {
    return 2500
  }

  return clamp(Math.round(parsedDelay), 2000, 5000)
}

function shouldForceFailure(): boolean {
  return String(Deno.env.get("MOCK_AI_FORCE_FAILURE") || "").trim().toLowerCase() === "true"
}

async function fetchWithTimeout(url: string, options: RequestInit, timeoutMs: number = requestTimeoutMs): Promise<Response> {
  return fetch(url, {
    ...options,
    signal: AbortSignal.timeout(timeoutMs),
  })
}

async function fetchJobApplication(applicationId: string): Promise<JobApplicationRow> {
  const response = await fetchWithTimeout(
    `${supabaseUrl}/rest/v1/job_applications?id=eq.${encodeURIComponent(applicationId)}&select=id,job_id,cv_file_url,ai_status,ai_analysis`,
    {
      method: "GET",
      headers: {
        ...adminHeaders,
        Accept: "application/json",
      },
    },
  )

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`Failed to fetch job application: ${body}`)
  }

  const rows = (await response.json()) as JobApplicationRow[]
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error("Job application not found")
  }

  return rows[0]
}

async function fetchJob(jobId: string): Promise<JobRow> {
  const response = await fetchWithTimeout(
    `${supabaseUrl}/rest/v1/jobs?id=eq.${encodeURIComponent(jobId)}&select=id,title,company,description`,
    {
      method: "GET",
      headers: {
        ...adminHeaders,
        Accept: "application/json",
      },
    },
  )

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`Failed to fetch job details: ${body}`)
  }

  const rows = (await response.json()) as JobRow[]
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error("Job not found")
  }

  return rows[0]
}

function encodeStorageObjectPath(path: string): string {
  return path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/")
}

function getFilenameFromPath(path: string): string {
  const parts = path.split("/").filter(Boolean)
  if (parts.length === 0) {
    return "cv_file.pdf"
  }

  return parts[parts.length - 1]
}

function buildJobText(job: JobRow): string {
  const title = String(job.title || "").trim()
  const company = String(job.company || "").trim()
  const description = String(job.description || "").trim()

  if (!description) {
    throw new Error("Job description is missing for AI analysis")
  }

  const sections: string[] = []
  if (title) {
    sections.push(`Title: ${title}`)
  }
  if (company) {
    sections.push(`Company: ${company}`)
  }
  sections.push(`Description:\n${description}`)

  return sections.join("\n\n")
}

async function fetchResumeFile(cvFilePath: string): Promise<ResumeFilePayload> {
  const normalizedPath = String(cvFilePath || "").trim()
  if (!normalizedPath) {
    throw new Error("cv_file_url is required for AI analysis")
  }

  const response = await fetchWithTimeout(
    `${supabaseUrl}/storage/v1/object/resumes/${encodeStorageObjectPath(normalizedPath)}`,
    {
      method: "GET",
      headers: {
        ...adminHeaders,
        Accept: "*/*",
      },
    },
    storageRequestTimeoutMs,
  )

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`Failed to download CV file from storage: ${body}`)
  }

  const fileBuffer = await response.arrayBuffer()
  const bytes = new Uint8Array(fileBuffer)

  if (bytes.byteLength === 0) {
    throw new Error("Downloaded CV file is empty")
  }

  const responseContentType = String(response.headers.get("content-type") || "").trim()
  const contentType = responseContentType.split(";")[0] || "application/octet-stream"

  return {
    filename: getFilenameFromPath(normalizedPath),
    contentType,
    bytes,
  }
}

async function patchJobApplication(applicationId: string, payload: Record<string, unknown>): Promise<void> {
  const response = await fetchWithTimeout(
    `${supabaseUrl}/rest/v1/job_applications?id=eq.${encodeURIComponent(applicationId)}`,
    {
      method: "PATCH",
      headers: {
        ...adminHeaders,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  )

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`Failed to patch job application: ${body}`)
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    })
  }

  if (request.method === "GET") {
    let aiApiHost = ""
    try {
      aiApiHost = AI_API_BASE_URL ? new URL(AI_API_BASE_URL).host : ""
    } catch {
      aiApiHost = "invalid-url"
    }

    return jsonResponse({
      status: "ok",
      function: "process_application",
      ai_mode: USE_MOCK_AI ? "mock" : "remote_http",
      ai_api_configured: Boolean(AI_API_BASE_URL.trim()),
      ai_api_host: aiApiHost,
    })
  }

  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405)
  }

  let payload: ProcessRequest

  try {
    payload = await request.json()
  } catch {
    return jsonResponse({ error: "Invalid JSON payload" }, 400)
  }

  const applicationId = String(payload.application_id || "").trim()
  if (!applicationId) {
    return jsonResponse({ error: "application_id is required" }, 400)
  }

  if (!payload.job_id || !payload.user_id) {
    return jsonResponse({ error: "job_id and user_id are required" }, 400)
  }

  console.log(`[process_application] Received webhook for application ${applicationId}`)

  try {
    const row = await fetchJobApplication(applicationId)
    const currentAiStatus = String(row.ai_status || "").trim().toLowerCase()
    const hasExistingAnalysis = row.ai_analysis !== null && row.ai_analysis !== undefined

    if (currentAiStatus === "completed" && hasExistingAnalysis) {
      console.log(`[process_application] Skipped ${applicationId}: already completed`)
      return jsonResponse(
        {
          application_id: applicationId,
          status: "success",
          ai_status: "completed",
          skipped: true,
          reason: "already_completed",
        },
        200,
      )
    }

    if (currentAiStatus === "processing") {
      console.log(`[process_application] Continuing ${applicationId}: processing without completed analysis`)
    }

    await patchJobApplication(applicationId, { ai_status: "processing" })
    await wait(getDelayMs())

    if (shouldForceFailure()) {
      throw new Error("Forced mock AI failure via MOCK_AI_FORCE_FAILURE")
    }

    const seed = [
      row.id,
      row.job_id || "",
      row.cv_file_url || "",
      String(payload.job_id),
      String(payload.user_id),
    ].join("|")

    const jobId = String(row.job_id || payload.job_id || "").trim()
    if (!jobId) {
      throw new Error("job_id is missing for this application")
    }

    const job = await fetchJob(jobId)
    const jobText = buildJobText(job)

    const cvFilePath = String(row.cv_file_url || payload.cv_file_url || "").trim()
    const resumeFile = await fetchResumeFile(cvFilePath)

    const analysis = await processAiAnalysis({
      job_text: jobText,
      cv_file: resumeFile,
    }, seed)

    const analysisError = typeof analysis.error === "string" ? analysis.error.trim() : ""
    if (analysisError) {
      throw new Error(analysisError)
    }

    const processedAt = new Date().toISOString()

    await patchJobApplication(applicationId, {
      ai_status: "completed",
      ai_analysis: {
        ...analysis,
        processed_at: processedAt,
      },
    })

    console.log(`[process_application] Completed webhook for application ${applicationId}`)

    return jsonResponse(
      {
        application_id: applicationId,
        status: "success",
        ai_status: "completed",
        processed_at: processedAt,
      },
      200,
    )
  } catch (error) {
    const errorMessage = toErrorMessage(error)
    console.error(`[process_application] Failed for application ${applicationId}: ${errorMessage}`)

    try {
      await patchJobApplication(applicationId, { ai_status: "failed" })
    } catch (statusError) {
      console.error(
        `[process_application] Could not set failed status for ${applicationId}: ${toErrorMessage(statusError)}`,
      )
    }

    return jsonResponse(
      {
        application_id: applicationId,
        status: "error",
        ai_status: "failed",
        error: errorMessage,
        processed_at: new Date().toISOString(),
      },
      500,
    )
  }
})

