# CVision AI API Integration & Architecture Guide (Deep Dive)

This document provides an exhaustive, step-by-step explanation of the AI Analysis API within the CVision project. It covers the architectural decisions, the exact code flow, data dictionaries for the expected APIs, security models, and a comprehensive guide on transitioning from the local Mock AI to a production-ready external AI Server.

---

## 1. Architectural Overview: Why Edge Functions?

In modern web applications, connecting a frontend directly to an AI API (like OpenAI or a custom Python backend) is a severe security risk. 
If the CVision React/Vanilla JS frontend called the AI directly:
1. **API Keys would be exposed** in the browser's Network Tab.
2. **CORS (Cross-Origin Resource Sharing)** issues would unnecessarily complicate the AI backend.
3. **Heavy computation payloads** would rely on the user's internet connection.

**The CVision Solution:** 
We use **Supabase Edge Functions** as an intermediary (Adapter Pattern).
- **Frontend** uploads the CV to Supabase Storage and inserts a row in the database.
- **Supabase Database Webhooks** (or direct Edge Function calls) trigger `process_application`.
- **`ai_adapter.ts`** acts as a secure server-to-server bridge. It holds the secret API tokens, formats the CV text and Job Description, and securely transmits them to your AI Server.

---

## 2. Anatomy of `ai_adapter.ts`

Location: `supabase/functions/process_application/ai_adapter.ts`

This file is the heart of the AI communication. It operates in two modes controlled by environment variables.

### A. Environment Configuration
```typescript
export const USE_MOCK_AI = Deno.env.get("USE_MOCK_AI") !== "false";
export const AI_API_BASE_URL = Deno.env.get("AI_API_BASE_URL") || "";
export const AI_API_TOKEN = Deno.env.get("AI_API_TOKEN") || "";
```
- `USE_MOCK_AI`: A boolean switch. If true (or not set), the system bypasses external HTTP calls and generates a mathematical mock response. If explicitly set to `"false"`, the system routes traffic to the real AI endpoint.
- `AI_API_BASE_URL`: The full URL to your Python/AI server (e.g., `https://myaiproject.herokuapp.com/api/v1`).
- `AI_API_TOKEN`: A secret string used to authenticate Supabase to your AI server (Bearer Token).

### B. The Mock Engine (`buildMockAnalysis`)
When `USE_MOCK_AI` is active, the system uses deterministic logic to generate a fake response. This is crucial for:
- CI/CD automated testing without spending AI API credits.
- Frontend UI development where instant responses are needed.

### C. The Real Engine (`fetchRealAiAnalysis`)
When `USE_MOCK_AI="false"`, this function executes a `fetch` request to your API.
- **Timeouts:** It enforces a standard timeout (usually 15-30 seconds). If your AI is slow, you must optimize it.
- **Headers:** It automatically sends `Content-Type: application/json` and `Authorization: Bearer {AI_API_TOKEN}`.

---

## 3. The API Contract (Data Dictionary)

This project now follows the **Primary FastAPI contract** documented in `docs/apiIntegration.md`.

### 3.1 Primary Endpoints (External AI Server)

1. `POST {AI_API_BASE_URL}/analyze`
- Content-Type: `application/json`
- Body:
```json
{
    "cv_text": "string",
    "job_text": "string"
}
```

2. `POST {AI_API_BASE_URL}/analyze-upload?job_text=...`
- Content-Type: `multipart/form-data`
- Multipart file field: `cv_file`
- Query parameter: `job_text`

### 3.2 Response Contract (Primary API)

Successful AI response payload:
```json
{
    "lexical_score": 12.34,
    "semantic_score": 56.78,
    "skills_score": 90.12,
    "experience_score": 80.0,
    "final_score": 62.30,
    "matched_skills": ["python", "sql"],
    "missing_skills": ["docker"],
    "level": "Mid",
    "strengths": ["High semantic alignment with job role"],
    "weaknesses": ["Missing key skills: docker"],
    "recommendation": "Good Match"
}
```

### 3.3 Error Handling Rule (Critical)

Some application-level failures may return HTTP `200` with payload:
```json
{ "error": "..." }
```

The integration layer **must treat any payload containing `error` as a failed analysis**, even when HTTP status is `200`.

### 3.4 How CVision Edge Function Calls the API

`supabase/functions/process_application/index.ts` now:
1. Reads the application row from `job_applications`.
2. Loads the job description from `jobs.description`.
3. Downloads the CV binary from Supabase Storage using `cv_file_url`.
4. Calls `/analyze-upload` with:
- query: `job_text`
- multipart file field: `cv_file`
5. Normalizes the result and stores it in `job_applications.ai_analysis`.

The legacy `handle_ai_response` flow can still call `/analyze` with extracted text (`cv_text`) when needed.

---

## 4. Building the Production AI Server (Deep Dive)

Below is an enterprise-grade example of how to build the receiving AI Server using **Python 3.11+** and **FastAPI**.

### 4.1. Prerequisites (`requirements.txt`)
```text
fastapi==0.104.1
uvicorn==0.23.2
pydantic==2.4.2
openai==1.3.5
```

### 4.2. Advanced Server Implementation (`main.py`)
This example includes Security, Validation, and OpenAI standard integration.

```python
import os
import json
from fastapi import FastAPI, Depends, HTTPException, Header, status
from pydantic import BaseModel, Field
from typing import List, Optional
from openai import AsyncOpenAI

app = FastAPI(title="CVision AI Analyzer API")
client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))

# SECURITY: The token your Supabase Edge Function will send
EXPECTED_TOKEN = os.getenv("API_SECRET_TOKEN", "default-dev-token")

# --- DATA MODELS ---
class AnalysisRequest(BaseModel):
    cv_text: str = Field(..., min_length=10, description="The full CV text")
    job_text: str = Field(..., min_length=10, description="The job requirements")

class AnalysisResponse(BaseModel):
    lexical_score: float = Field(..., ge=0, le=100)
    semantic_score: float = Field(..., ge=0, le=100)
    skills_score: float = Field(..., ge=0, le=100)
    experience_score: float = Field(..., ge=0, le=100)
    final_score: float = Field(..., ge=0, le=100)
    matched_skills: List[str]
    missing_skills: List[str]
    level: str
    strengths: List[str]
    weaknesses: List[str]
    recommendation: str

# --- SECURITY MIDDLEWARE ---
def verify_token(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization header"
        )
    token = authorization.split(" ")[1]
    if token != EXPECTED_TOKEN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid internal token"
        )

# --- CORE ROUTE ---
@app.post("/analyze", response_model=AnalysisResponse)
async def analyze_cv(request: AnalysisRequest, auth: None = Depends(verify_token)):
    try:
        # Prompt Engineering for strict JSON output from OpenAI
        system_prompt = """
        You are an expert HR Recruiter AI. 
        Compare the provided CV to the Job Description.
        You MUST respond in strict JSON format with exactly these keys:
        "lexical_score", "semantic_score", "skills_score", "experience_score", "final_score",
        "matched_skills", "missing_skills", "level", "strengths", "weaknesses", "recommendation".
        """
        
        user_prompt = f"CV:\n{request.cv_text}\n\nJob Description:\n{request.job_text}"

        # Call OpenAI (Example)
        completion = await client.chat.completions.create(
            model="gpt-4-1106-preview", # Use JSON mode capable models
            response_format={ "type": "json_object" },
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.2 # Low temperature for consistent output
        )

        response_string = completion.choices[0].message.content
        ai_data = json.loads(response_string)

        return AnalysisResponse(**ai_data)

    except Exception as e:
        # Prevent 500 errors from breaking the Supabase function
        print(f"AI ERROR: {str(e)}")
        raise HTTPException(status_code=500, detail="AI Processing Failure")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", 8002)))
```

---

## 5. Step-by-Step Transition Guide

When your Python server is running (e.g., deployed on Render, AWS EC2, or Railway), here is exactly how to link it to CVision.

### Step 1: Set Up Supabase Local/Production Secrets
You must configure the environment variables via the Supabase CLI.

**For a Remote (Production) Supabase Project:**
```bash
# 1. Disable the fallback mock system
supabase secrets set USE_MOCK_AI="false" --project-ref <your-project-id>

# 2. Provide the absolute URL linking to your Python FastAPI server
supabase secrets set AI_API_BASE_URL="https://your-custom-ai.onrender.com" --project-ref <your-project-id>

# 3. Provide the security token ensuring only Supabase can call your API
supabase secrets set AI_API_TOKEN="your-super-secret-production-token" --project-ref <your-project-id>
```

**For Local Development:**
Create a `.env.local` file inside `supabase/functions/` (do NOT commit this to Git).
```env
USE_MOCK_AI=false
AI_API_BASE_URL=http://host.docker.internal:8002
AI_API_TOKEN=your-super-secret-production-token
```

### Step 2: Deploy the Edge Function
Once the secrets are registered, you must re-deploy the edge function so it restarts with the new environment variables.
```bash
supabase functions deploy process_application --project-ref <your-project-id>
```

---

## 6. Testing & Debugging the Integration

Before testing through the CVision Frontend UI, verify your AI Server works independently.

### 6.1. cURL Test
Run this in your terminal to directly hit your new Python API:
```bash
curl -X POST "https://your-custom-ai.onrender.com/analyze" \
     -H "Authorization: Bearer your-super-secret-production-token" \
     -H "Content-Type: application/json" \
     -d '{
         "cv_text": "Experienced Software Engineer with 5 years in React and Node.js...",
         "job_text": "Looking for a Full Stack Developer with React, Node, and AWS experience."
         }'
```

Upload variant:
```bash
curl -X POST "https://your-custom-ai.onrender.com/analyze-upload?job_text=Full%20Stack%20Developer" \
    -H "Authorization: Bearer your-super-secret-production-token" \
    -F "cv_file=@./candidate_cv.pdf"
```

### 6.2. Viewing Supabase Logs
If the frontend UI gets stuck on "Analyzing..." after the switch, you need to check the Edge Function logs:
1. Go to the Supabase UI Dashboard.
2. Navigate to **Edge Functions** $\rightarrow$ **process_application**.
3. Click on the **Logs** tab.
4. Look for HTTP errors (e.g., `401 Unauthorized` means your `AI_API_TOKEN` is mismatched, `500 Internal Server Error` means your Python script crashed, or `Failed to fetch` means `AI_API_BASE_URL` is unreachable).
