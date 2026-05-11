const DEFAULT_DELAY_MS = 700

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function scoreFromText(extractedText) {
  const words = (extractedText || '')
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0).length

  return clamp(45 + Math.round(words / 12), 35, 98)
}

export function buildMockAiRequest({ applicationId, job, candidate, webhookUrl }) {
  return {
    application_id: applicationId,
    job: {
      id: job?.id,
      title: job?.title,
      description: job?.description,
      requirements: job?.requirements ?? [],
      skills: job?.skills ?? [],
    },
    candidate: {
      id: candidate?.id,
      extracted_text: candidate?.extractedText ?? '',
    },
    webhook_url: webhookUrl,
  }
}

export async function analyzeWithMockAi(requestPayload, options = {}) {
  const { delayMs = DEFAULT_DELAY_MS, forceError = false } = options

  await wait(delayMs)

  const applicationId = requestPayload?.application_id

  if (!applicationId) {
    throw new Error('application_id is required')
  }

  if (forceError) {
    return {
      application_id: applicationId,
      status: 'error',
      results: null,
      processed_at: new Date().toISOString(),
    }
  }

  const matchScore = scoreFromText(requestPayload?.candidate?.extracted_text)
  const predictedLevel = matchScore >= 80 ? 'Senior' : matchScore >= 60 ? 'Mid' : 'Junior'

  return {
    application_id: applicationId,
    status: 'success',
    results: {
      match_score: matchScore,
      predicted_level: predictedLevel,
      strengths: [
        'CV structure is clear and parse-friendly',
        'Relevant role keywords are present in experience entries',
      ],
      weaknesses: [
        'Limited quantified outcomes in previous roles',
        'Testing and quality practices are not clearly described',
      ],
      ranking_score: Number((matchScore / 10).toFixed(2)),
    },
    processed_at: new Date().toISOString(),
  }
}

export async function retryMockAiAnalysis({ applicationId, job, candidate, webhookUrl }, options = {}) {
  const request = buildMockAiRequest({ applicationId, job, candidate, webhookUrl })

  return analyzeWithMockAi(request, {
    delayMs: options.delayMs ?? DEFAULT_DELAY_MS,
    forceError: options.forceError ?? false,
  })
}
