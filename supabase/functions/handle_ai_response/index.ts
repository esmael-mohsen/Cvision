import { processAiAnalysis } from "../process_application/ai_adapter.ts"

declare const Deno: {
  env: {
    get: (name: string) => string | undefined
  }
  serve: (handler: (request: Request) => Response | Promise<Response>) => void  
}

type AnalyzeRequest = {
  application_id?: string
  job_id?: string
  user_id?: string
  extracted_text?: string
}

type AnalyzeResult = {
  match_score: number
  predicted_level: string
  strengths: string[]
  weaknesses: string[]
  analysis_summary?: string
  [key: string]: unknown
}

type ApplicationRow = {
  extracted_text: string | null
  job_id: string | null
}

type JobRow = {
  title: string | null
  company: string | null
  description: string | null
}

const supabaseUrl = Deno.env.get("SUPABASE_URL")
const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")

if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
}

const adminHeaders = {
  apikey: supabaseServiceRoleKey,
  Authorization: `Bearer ${supabaseServiceRoleKey}`,
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })
}

async function setApplicationStatus(applicationId: string, status: string): Promise<void> {
  const response = await fetch(
    `${supabaseUrl}/rest/v1/applications?id=eq.${applicationId}`,
    {
      method: "PATCH",
      headers: {
        ...adminHeaders,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ai_status: status }),
    },
  )

  if (!response.ok) {
    const message = await response.text()
    throw new Error(`Failed to update ai_status: ${message}`)
  }
}

async function fetchApplication(applicationId: string): Promise<ApplicationRow> {
  const response = await fetch(
    `${supabaseUrl}/rest/v1/applications?id=eq.${applicationId}&select=id,job_id,extracted_text`,
    {
      method: "GET",
      headers: {
        ...adminHeaders,
        Accept: "application/json",
      },
    },
  )

  if (!response.ok) {
    const message = await response.text()
    throw new Error(`Failed to read application: ${message}`)
  }

  const rows = (await response.json()) as ApplicationRow[]

  if (!rows.length) {
    throw new Error("Application not found")
  }

  return rows[0]
}

async function fetchJob(jobId: string): Promise<JobRow> {
  const response = await fetch(
    `${supabaseUrl}/rest/v1/jobs?id=eq.${encodeURIComponent(jobId)}&select=title,company,description`,
    {
      method: "GET",
      headers: {
        ...adminHeaders,
        Accept: "application/json",
      },
    },
  )

  if (!response.ok) {
    const message = await response.text()
    throw new Error(`Failed to read job details: ${message}`)
  }

  const rows = (await response.json()) as JobRow[]

  if (!rows.length) {
    throw new Error("Job not found")
  }

  return rows[0]
}

function buildJobText(job: JobRow): string {
  const title = String(job.title || "").trim()
  const company = String(job.company || "").trim()
  const description = String(job.description || "").trim()

  if (!description) {
    throw new Error("Job description is missing")
  }

  const parts: string[] = []
  if (title) {
    parts.push(`Title: ${title}`)
  }
  if (company) {
    parts.push(`Company: ${company}`)
  }
  parts.push(`Description:\n${description}`)

  return parts.join("\n\n")
}

async function upsertAnalysisResult(
  applicationId: string,
  result: AnalyzeResult,
  processedAt: string,
): Promise<void> {
  const payload = {
    application_id: applicationId,
    match_score: result.match_score,
    predicted_level: result.predicted_level,
    strengths: result.strengths,
    weaknesses: result.weaknesses,
    ranking_score: Number((Math.max(0, Math.min(100, Number(result.match_score || 0))) / 10).toFixed(2)),
    processed_at: processedAt,
    raw_response: {
      provider: "mock-ai",
      status: "success",
      result,
    },
  }

  const response = await fetch(
    `${supabaseUrl}/rest/v1/analysis_results?on_conflict=application_id`,
    {
      method: "POST",
      headers: {
        ...adminHeaders,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates",
      },
      body: JSON.stringify(payload),
    },
  )

  if (!response.ok) {
    const message = await response.text()
    throw new Error(`Failed to upsert analysis result: ${message}`)
  }
}

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405)
  }

  let payload: AnalyzeRequest

  try {
    payload = await request.json()
  } catch {
    return jsonResponse({ error: "Invalid JSON payload" }, 400)
  }

  const applicationId = payload.application_id?.trim()

  if (!applicationId) {
    return jsonResponse({ error: "application_id is required" }, 400)
  }

  try {
    await setApplicationStatus(applicationId, "processing")

    const applicationRow = await fetchApplication(applicationId)

    const extractedText = String(payload.extracted_text ?? applicationRow.extracted_text ?? "").trim()
    if (!extractedText) {
      throw new Error("extracted_text is required for handle_ai_response")
    }

    const jobId = String(payload.job_id ?? applicationRow.job_id ?? "").trim()
    if (!jobId) {
      throw new Error("job_id is required for handle_ai_response")
    }

    const job = await fetchJob(jobId)
    const jobText = buildJobText(job)

    const processedAt = new Date().toISOString()
    const result = await processAiAnalysis({
      job_text: jobText,
      cv_text: extractedText,
    })
    
    await upsertAnalysisResult(applicationId, result, processedAt)

    await setApplicationStatus(applicationId, "completed")

    return jsonResponse({
      application_id: applicationId,
      status: "success",
      results: result,
      processed_at: processedAt,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error"

    try {
      await setApplicationStatus(applicationId, "failed")
    } catch {
      // The endpoint still returns the original failure payload.
    }

    return jsonResponse(
      {
        application_id: applicationId,
        status: "error",
        results: null,
        processed_at: new Date().toISOString(),
        error: message,
      },
      500,
    )
  }
})

