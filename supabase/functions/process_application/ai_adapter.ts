export interface AiUploadFile {
  filename: string;
  contentType: string;
  bytes: Uint8Array;
}

export interface AiRequest {
  job_text: string;
  cv_text?: string;
  cv_file?: AiUploadFile;
}

type JsonRecord = Record<string, unknown>;

function isExplicitFalse(value: string | undefined): boolean {
  if (value === undefined) {
    return false;
  }

  return String(value).trim().toLowerCase() === "false";
}

function resolveUseMockAi(): boolean {
  const primary = Deno.env.get("USE_MOCK_AI");
  if (primary !== undefined) {
    return !isExplicitFalse(primary);
  }

  const legacy = Deno.env.get("MOCK_AI_MODE");
  if (legacy !== undefined) {
    return !isExplicitFalse(legacy);
  }

  return !String(Deno.env.get("AI_API_BASE_URL") || "").trim();
}

export const USE_MOCK_AI = resolveUseMockAi();
export const AI_API_BASE_URL = Deno.env.get("AI_API_BASE_URL") || "";
export const AI_API_TOKEN = Deno.env.get("AI_API_TOKEN") || "";

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function hashSeed(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function toRecord(value: unknown): JsonRecord | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as JsonRecord;
}

function toFiniteNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => String(item ?? "").trim())
    .filter((item) => item.length > 0);
}

function toNonEmptyString(value: unknown, fallback: string): string {
  const text = String(value ?? "").trim();
  return text.length > 0 ? text : fallback;
}

function toOptionalString(value: unknown): string | null {
  const text = String(value ?? "").trim();
  return text.length > 0 ? text : null;
}

function getApiError(payload: unknown): string | null {
  const record = toRecord(payload);
  if (!record) {
    return null;
  }

  const message = record.error;
  if (typeof message === "string" && message.trim().length > 0) {
    return message.trim();
  }

  return null;
}

function getAnyApiError(payload: unknown): string | null {
  const directError = getApiError(payload);
  if (directError) {
    return directError;
  }

  const record = toRecord(payload);
  if (!record) {
    return null;
  }

  return getApiError(record.result);
}

function buildRecommendationFromScore(score: number): string {
  if (score >= 80) {
    return "Excellent Match";
  }

  if (score >= 65) {
    return "Good Match";
  }

  if (score >= 50) {
    return "Moderate Match";
  }

  return "Weak Match";
}

function normalizeLegacyTopCandidates(payload: JsonRecord): JsonRecord | null {
  const candidates = payload.top_candidates ?? payload.topCandidates;

  if (!Array.isArray(candidates) || candidates.length === 0) {
    return null;
  }

  const candidate = toRecord(candidates[0]);
  if (!candidate) {
    return null;
  }

  const matchScoreRaw = toFiniteNumber(
    candidate["Match Score"] ?? candidate.match_score ?? candidate.matchScore,
    0,
  );
  const finalScoreRaw = toFiniteNumber(
    candidate["Final Score"] ?? candidate.final_score ?? candidate.finalScore,
    matchScoreRaw,
  );
  const skillsScoreRaw = toFiniteNumber(
    candidate["Skill Score"] ?? candidate.skills_score ?? candidate.skill_score,
    0,
  );

  const matchScore = clamp(matchScoreRaw, 0, 100);
  const finalScore = clamp(finalScoreRaw, 0, 100);
  const skillsScore = clamp(skillsScoreRaw > 0 && skillsScoreRaw <= 10 ? skillsScoreRaw * 10 : skillsScoreRaw, 0, 100);

  const strengths = toStringArray(candidate.Strengths ?? candidate.strengths);
  const weaknesses = toStringArray(candidate.Weaknesses ?? candidate.weaknesses);
  const predictedLevel = toNonEmptyString(
    candidate.Level ?? candidate.level ?? candidate["Predicted Level"] ?? candidate.predicted_level,
    "Unknown",
  );

  return normalizePrimaryResult({
    lexical_score: matchScore,
    semantic_score: 0,
    skills_score: skillsScore,
    experience_score: 0,
    final_score: finalScore,
    matched_skills: [],
    missing_skills: [],
    level: predictedLevel,
    strengths,
    weaknesses,
    recommendation: buildRecommendationFromScore(finalScore),
  });
}

function normalizeAnyResult(payload: unknown): JsonRecord {
  const record = toRecord(payload);
  if (!record) {
    throw new Error("AI API returned invalid result payload");
  }

  if (record.result !== undefined) {
    const nested = toRecord(record.result);
    if (nested) {
      const rootXai = toRecord(record.xai ?? record.explainability);
      const nestedXai = toRecord(nested.xai ?? nested.explainability);
      const mergedNested = nested.xai === undefined
        ? { ...nested, xai: nestedXai ?? rootXai }
        : nested;

      if (
        mergedNested.xai !== undefined ||
        mergedNested.lexical_score !== undefined ||
        mergedNested.final_score !== undefined ||
        mergedNested.matched_skills !== undefined
      ) {
        return normalizePrimaryResult(mergedNested);
      }

      const legacy = normalizeLegacyTopCandidates(nested);
      if (legacy) {
        return legacy;
      }
    }
  }

  if (
    record.xai !== undefined ||
    record.explainability !== undefined ||
    record.lexical_score !== undefined ||
    record.final_score !== undefined ||
    record.matched_skills !== undefined
  ) {
    const recordXai = toRecord(record.xai ?? record.explainability);
    return normalizePrimaryResult(record.xai === undefined && recordXai ? { ...record, xai: recordXai } : record);
  }

  const legacy = normalizeLegacyTopCandidates(record);
  if (legacy) {
    return legacy;
  }

  return normalizePrimaryResult(record);
}

function extractFastApiMissingFields(payload: unknown): string[] {
  const record = toRecord(payload);
  if (!record) {
    return [];
  }

  const detail = record.detail;
  if (!Array.isArray(detail)) {
    return [];
  }

  const fields: string[] = [];

  for (const item of detail) {
    const entry = toRecord(item);
    if (!entry) {
      continue;
    }

    const msg = String(entry.msg ?? "").toLowerCase();
    if (!msg.includes("field required")) {
      continue;
    }

    const loc = entry.loc;
    if (!Array.isArray(loc) || loc.length === 0) {
      continue;
    }

    const last = loc[loc.length - 1];
    const field = String(last ?? "").trim();
    if (field) {
      fields.push(field);
    }
  }

  return fields;
}

function getPayloadDebugString(payload: unknown): string {
  if (typeof payload === "string") {
    return payload.slice(0, 280);
  }

  if (!payload) {
    return "<empty response>";
  }

  try {
    return JSON.stringify(payload).slice(0, 280);
  } catch {
    return "<unserializable payload>";
  }
}

async function readJsonPayload(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`AI API returned non-JSON response: ${text.slice(0, 280)}`);
  }
}

function buildApiUrl(pathname: string): string {
  const base = AI_API_BASE_URL.trim().replace(/\/+$/, "");
  if (!base) {
    throw new Error("AI_API_BASE_URL is required when USE_MOCK_AI=false");
  }

  return `${base}${pathname}`;
}

function buildAuthHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
  const token = AI_API_TOKEN.trim();
  const headers: Record<string, string> = { ...extraHeaders };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

function normalizePrimaryResult(payload: unknown): JsonRecord {
  const result = toRecord(payload);
  if (!result) {
    throw new Error("AI API returned invalid result payload");
  }

  const xai = toRecord(result.xai ?? result.explainability);
  const scoreBreakdown = toRecord(xai?.score_breakdown);

  const lexicalScore = clamp(toFiniteNumber(result.lexical_score ?? scoreBreakdown?.lexical_score), 0, 100);
  const semanticScore = clamp(toFiniteNumber(result.semantic_score ?? scoreBreakdown?.semantic_score), 0, 100);
  const skillsScore = clamp(toFiniteNumber(result.skills_score ?? scoreBreakdown?.skills_score), 0, 100);
  const experienceScore = clamp(toFiniteNumber(result.experience_score ?? scoreBreakdown?.experience_score), 0, 100);
  const finalScore = clamp(toFiniteNumber(result.final_score ?? scoreBreakdown?.final_score), 0, 100);
  const ensembleScore = clamp(toFiniteNumber(result.ensemble_score ?? scoreBreakdown?.ensemble_score), 0, 100);

  const matchedSkills = toStringArray(result.matched_skills).length > 0
    ? toStringArray(result.matched_skills)
    : toStringArray(xai?.top_matching_keywords);
  const missingSkills = toStringArray(result.missing_skills).length > 0
    ? toStringArray(result.missing_skills)
    : toStringArray(xai?.top_missing_keywords);
  const strengths = toStringArray(result.strengths);
  const weaknesses = toStringArray(result.weaknesses);
  const xaiWhy = toStringArray(xai?.why);

  const normalizedStrengths = strengths.length > 0
    ? strengths
    : xaiWhy.length > 0
      ? xaiWhy
      : matchedSkills.slice(0, 5);
  const normalizedWeaknesses = weaknesses.length > 0
    ? weaknesses
    : missingSkills.slice(0, 5).map((skill) => `Missing key skill: ${skill}`);

  const level = toNonEmptyString(result.level, "Unknown");
  const recommendation = toNonEmptyString(result.recommendation ?? xai?.recommendation, "No recommendation provided.");
  const decision = toOptionalString(result.decision ?? xai?.decision);

  return {
    match_score: finalScore,
    predicted_level: level,
    strengths: normalizedStrengths,
    weaknesses: normalizedWeaknesses,
    analysis_summary: recommendation,
    lexical_score: lexicalScore,
    semantic_score: semanticScore,
    skills_score: skillsScore,
    experience_score: experienceScore,
    final_score: finalScore,
    ensemble_score: ensembleScore,
    matched_skills: matchedSkills,
    missing_skills: missingSkills,
    level,
    recommendation,
    decision,
    xai: xai
      ? {
        decision,
        recommendation,
        score_breakdown: {
          lexical_score: lexicalScore,
          semantic_score: semanticScore,
          skills_score: skillsScore,
          experience_score: experienceScore,
          final_score: finalScore,
          ensemble_score: ensembleScore,
        },
        why: xaiWhy,
        top_matching_keywords: toStringArray(xai.top_matching_keywords),
        top_missing_keywords: toStringArray(xai.top_missing_keywords),
        matched_skills: toStringArray(xai.matched_skills).length > 0
          ? toStringArray(xai.matched_skills)
          : matchedSkills,
        missing_skills: toStringArray(xai.missing_skills).length > 0
          ? toStringArray(xai.missing_skills)
          : missingSkills,
      }
      : null,
  };
}

async function callAnalyzeByText(cvText: string, jobText: string): Promise<JsonRecord> {
  const response = await fetch(buildApiUrl("/analyze"), {
    method: "POST",
    headers: buildAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      cv_text: cvText,
      job_text: jobText,
    }),
    signal: AbortSignal.timeout(30000),
  });

  const payload = await readJsonPayload(response);

  if (!response.ok) {
    throw new Error(`AI /analyze failed (${response.status}): ${getPayloadDebugString(payload)}`);
  }

  const appError = getAnyApiError(payload);
  if (appError) {
    throw new Error(`AI /analyze application error: ${appError}`);
  }

  return normalizeAnyResult(payload);
}

async function callAnalyzeByUpload(file: AiUploadFile, jobText: string): Promise<JsonRecord> {
  const primaryUrl = `${buildApiUrl("/analyze-upload")}?job_text=${encodeURIComponent(jobText)}`;
  const headers = buildAuthHeaders();
  const uploadFile = new File([file.bytes], file.filename || "cv_file.pdf", {
    type: file.contentType || "application/octet-stream",
  });

  const primaryForm = new FormData();
  primaryForm.set("job_text", jobText);
  primaryForm.set("cv_file", uploadFile);

  const primaryResponse = await fetch(primaryUrl, {
    method: "POST",
    headers: Object.keys(headers).length > 0 ? headers : undefined,
    body: primaryForm,
    signal: AbortSignal.timeout(60000),
  });

  const primaryPayload = await readJsonPayload(primaryResponse);

  if (primaryResponse.ok) {
    const appError = getAnyApiError(primaryPayload);
    if (appError) {
      throw new Error(`AI /analyze-upload application error: ${appError}`);
    }

    return normalizeAnyResult(primaryPayload);
  }

  const missingFields = extractFastApiMissingFields(primaryPayload);
  const shouldRetryLegacy =
    primaryResponse.status === 422 && (missingFields.includes("file") || missingFields.includes("job_text"));

  if (!shouldRetryLegacy) {
    throw new Error(
      `AI /analyze-upload failed (${primaryResponse.status}): ${getPayloadDebugString(primaryPayload)}`,
    );
  }

  const legacyForm = new FormData();
  legacyForm.set("file", uploadFile);
  legacyForm.set("job_text", jobText);

  const legacyResponse = await fetch(buildApiUrl("/analyze-upload"), {
    method: "POST",
    headers: Object.keys(headers).length > 0 ? headers : undefined,
    body: legacyForm,
    signal: AbortSignal.timeout(60000),
  });

  const legacyPayload = await readJsonPayload(legacyResponse);

  if (!legacyResponse.ok) {
    throw new Error(
      `AI /analyze-upload legacy attempt failed (${legacyResponse.status}): ${getPayloadDebugString(legacyPayload)}`,
    );
  }

  const legacyError = getAnyApiError(legacyPayload);
  if (legacyError) {
    throw new Error(`AI /analyze-upload legacy application error: ${legacyError}`);
  }

  return normalizeAnyResult(legacyPayload);
}

async function fetchRealAiAnalysis(request: AiRequest): Promise<JsonRecord> {
  const jobText = String(request.job_text || "").trim();
  if (!jobText) {
    throw new Error("job_text is required for AI analysis");
  }

  if (request.cv_file) {
    return callAnalyzeByUpload(request.cv_file, jobText);
  }

  const cvText = String(request.cv_text || "").trim();
  if (!cvText) {
    throw new Error("Either cv_file or cv_text must be provided for AI analysis");
  }

  return callAnalyzeByText(cvText, jobText);
}

export function buildMockAnalysis(seedSource: string): JsonRecord {
  const hash = hashSeed(seedSource);
  const offset = hash % 36;
  const finalScore = clamp(45 + offset, 35, 98);
  const lexicalScore = clamp(finalScore - 8, 0, 100);
  const semanticScore = clamp(finalScore + 4, 0, 100);
  const skillsScore = clamp(finalScore + 2, 0, 100);
  const experienceScore = clamp(finalScore - 4, 0, 100);
  const predictedLevel = finalScore >= 80 ? "Senior" : finalScore >= 60 ? "Mid" : "Junior";
  const recommendation =
    finalScore >= 80
      ? "Excellent Match"
      : finalScore >= 65
        ? "Good Match"
        : finalScore >= 50
          ? "Moderate Match"
          : "Weak Match";

  return {
    match_score: finalScore,
    predicted_level: predictedLevel,
    strengths: [
      "CV appears structurally clean and parse-friendly",
      "Profile contains role-relevant language and skills",
    ],
    weaknesses: [
      "Limited quantified outcomes in past achievements",
      "Testing and quality practices are not clearly detailed",
    ],
    analysis_summary: recommendation,
    lexical_score: lexicalScore,
    semantic_score: semanticScore,
    skills_score: skillsScore,
    experience_score: experienceScore,
    final_score: finalScore,
    matched_skills: ["problem-solving", "communication"],
    missing_skills: ["testing"],
    level: predictedLevel,
    recommendation,
    decision: finalScore >= 65 ? "MATCH" : "REVIEW",
    xai: {
      decision: finalScore >= 65 ? "MATCH" : "REVIEW",
      recommendation,
      score_breakdown: {
        lexical_score: lexicalScore,
        semantic_score: semanticScore,
        skills_score: skillsScore,
        experience_score: experienceScore,
        final_score: finalScore,
        ensemble_score: clamp(finalScore / 3, 0, 100),
      },
      why: [
        "Matched role-relevant skills in the candidate profile",
        "CV wording overlaps with the job description",
      ],
      top_matching_keywords: ["problem-solving", "communication"],
      top_missing_keywords: ["testing"],
    },
  };
}

export async function processAiAnalysis(request: AiRequest, seedSource: string = ""): Promise<JsonRecord> {
  console.log(`[ai_adapter] Active mode: ${USE_MOCK_AI ? "Mock" : "Remote HTTP"}`);

  if (USE_MOCK_AI) {
    return buildMockAnalysis(seedSource || `${request.job_text || ""}|${request.cv_text || ""}`);
  }

  return fetchRealAiAnalysis(request);
}
