# API Integration Contract — CVision (FastAPI)

> الهدف من الملف ده: يبقى **مرجع واحد واضح** لأي AI agent / service هتعمل client integration مع الـAPI من غير أخطاء (أسماء الحقول، الـContent-Type، الـendpoints، شكل الـresponse، وإزاي تكتشف وتتعامل مع الأخطاء).

**مهم جدًا:** الريبو فيه **نسختين API**:
1) **النسخة المُوصى بيها (Primary / Stable)**: `code/app.py` (اللي الدوك الحالية ماشية عليها)
2) **نسخة بديلة (Alternate)**: `app/main.py` (endpoints مختلفة + formats مختلفة)

لو أنت “client” وعايز أقل مخاطرة: استخدم **Primary API**.

---

## 0) Base URL + Docs

- Base URL (افتراضي محلي): `http://127.0.0.1:8002`
- Swagger UI: `GET /docs`
- OpenAPI JSON: `GET /openapi.json`

## 0.1 Contract (machine-readable summary)

```yaml
primary_api:
  base_url: http://127.0.0.1:8002
  health:
    method: GET
    path: /
  analyze:
    method: POST
    path: /analyze
    content_type: application/json
    body:
      cv_text: string
      job_text: string
    success: Result
    app_error_shape: {error: string}  # ممكن ييجي مع HTTP 200
  analyze_upload:
    method: POST
    path: /analyze-upload
    query:
      job_text: string
    multipart:
      cv_file: file  # pdf|docx
    success: {filename: string, result: Result}
    app_error_shape: {error: string}  # ممكن ييجي مع HTTP 200

Result:
  lexical_score: number  # ~0..100
  semantic_score: number # ~0..100
  skills_score: number   # ~0..100
  experience_score: number # ~0..100
  final_score: number    # 0..100
  matched_skills: [string]
  missing_skills: [string]
  level: string
  strengths: [string]
  weaknesses: [string]
  recommendation: string
```

---

## 1) Primary API (Recommended) — Server: `code/app.py`

### 1.1 تشغيل السيرفر (طرق شغّالة)

**الطريقة الموصى بيها (زي الدوك):**
- من root بتاع المشروع:
  - `fastapi run code/app.py --port 8002 --host 127.0.0.1`

**بديل باستخدام uvicorn (مهم تشتغل من فولدر code):**
- `cd code`
- `uvicorn app:app --host 127.0.0.1 --port 8002`

> ملاحظة: داخل `code/app.py` فيه imports من `engine.*`، فـ تشغيل uvicorn من root بـ`uvicorn code.app:app` غالبًا هيكسر imports إلا لو ضفت `code/` للـPYTHONPATH.

### 1.2 Health Check

#### `GET /`
- الهدف: تتأكد السيرفر شغال.
- Response (JSON):
  ```json
  {"message": "CVision API is running 🚀"}
  ```

---

## 2) Endpoint: Analyze Text

### `POST /analyze`

**Content-Type:** `application/json`

**Request Body (JSON):**
```json
{
  "cv_text": "...",
  "job_text": "..."
}
```

**Fields:**
- `cv_text` (string, required): نص الـCV
- `job_text` (string, required): نص وصف الوظيفة

**Success Response (200):** (نفس شكل Object النتيجة في القسم 4)

**Error Response (IMPORTANT):**
- لو `cv_text` أو `job_text` فاضيين/مش موجودين: بيرجع JSON فيه `error` **وغالبًا بنفس كود HTTP 200** (مش 4xx).

Example:
```json
{ "error": "cv_text and job_text are required" }
```

**Integration Rule:**
- اعتبر الاستدعاء **فاشل** لو في الـJSON key باسم `error` حتى لو `status_code == 200`.

**FastAPI validation errors (422):**
- لو بعت body فاضي/مش JSON صحيح، غالبًا هتاخد 422 من FastAPI قبل ما الكود يوصل للـlogic.

---

## 3) Analyze Upload (File Upload)

### 3.1 POST /analyze-upload
**Purpose:** رفع ملف CV (PDF/DOCX) + نص الوظيفة.

**Request:**
- Method: `POST`
- Path: `/analyze-upload`
- File: `multipart/form-data`
- Job text: **Query Parameter** (مش form field)

**Query Params:**
- `job_text` (string, required)

**Multipart Form:**
- `cv_file` (file, required)  ← **اسم الحقل لازم يكون كده بالظبط**

**Supported file types:**
- `.pdf`
- `.docx`

**Success Response (200):**
```json
{
  "filename": "OriginalFileName.pdf",
  "result": {
    "lexical_score": 0,
    "semantic_score": 0,
    "skills_score": 0,
    "experience_score": 0,
    "final_score": 0,
    "matched_skills": [],
    "missing_skills": [],
    "level": "Mid",
    "strengths": [],
    "weaknesses": [],
    "recommendation": "Weak Match"
  }
}
```

**Error Responses (IMPORTANT):**
- لو `job_text` مش موجود: 
```json
{ "error": "job_text is required" }
```
- لو استخراج النص فشل:
```json
{ "error": "Failed to extract text: ..." }
```

**Integration Rule:**
- زي `/analyze`: اعتبرها فشل لو في key اسمه `error`.

**FastAPI validation errors (422):**
- لو `cv_file` مش موجود في الـmultipart، غالبًا هتاخد 422.

---

## 4) Result Object Schema (Primary API)

ده شكل الـobject اللي بيرجع من `/analyze` مباشرة، أو جوه `result` في `/analyze-upload`.

### 4.1 JSON shape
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

### 4.2 Types + ranges
- `lexical_score` (number): نسبة مئوية تقريبًا 0 → 100
- `semantic_score` (number): نسبة مئوية تقريبًا 0 → 100
- `skills_score` (number): نسبة مئوية تقريبًا 0 → 100
- `experience_score` (number): نسبة مئوية تقريبًا 0 → 100
- `final_score` (number): 0 → 100
- `matched_skills` (string[]) 
- `missing_skills` (string[])
- `level` (string) — حاليًا غالبًا ثابتة `"Mid"`
- `strengths` (string[])
- `weaknesses` (string[])
- `recommendation` (string): واحدة من:
  - `Excellent Match`
  - `Good Match`
  - `Moderate Match`
  - `Weak Match`

**ملحوظة:** القيم ممكن تتغير حسب تحديثات الـengine، لكن المفاتيح (keys) دي هي اللي موجودة حاليًا.

---

## 5) Integration Examples

### 5.1 cURL — analyze (JSON)
```bash
curl -X POST "http://127.0.0.1:8002/analyze" \
  -H "Content-Type: application/json" \
  -d "{\"cv_text\":\"Senior Python Developer...\",\"job_text\":\"Looking for Python...\"}"
```

### 5.2 cURL — analyze-upload (multipart + query)
```bash
curl -X POST "http://127.0.0.1:8002/analyze-upload?job_text=Python%20Developer" \
  -F "cv_file=@./path/to/cv.pdf"
```

### 5.3 Python (requests) — robust client
```python
import requests

BASE_URL = "http://127.0.0.1:8002"

class CVisionAPIError(RuntimeError):
    pass


def _raise_if_error(payload: dict):
    # API بيرجع {"error": "..."} أحيانًا بكود 200
    if isinstance(payload, dict) and payload.get("error"):
        raise CVisionAPIError(payload["error"])


def analyze_text(cv_text: str, job_text: str, timeout: int = 30) -> dict:
    url = f"{BASE_URL}/analyze"
    resp = requests.post(url, json={"cv_text": cv_text, "job_text": job_text}, timeout=timeout)
    resp.raise_for_status()
    data = resp.json()
    _raise_if_error(data)
    return data


def analyze_upload(cv_file_path: str, job_text: str, timeout: int = 60) -> dict:
    url = f"{BASE_URL}/analyze-upload"
    with open(cv_file_path, "rb") as f:
        resp = requests.post(
            url,
            params={"job_text": job_text},
            files={"cv_file": f},
            timeout=timeout,
        )
    resp.raise_for_status()
    data = resp.json()
    _raise_if_error(data)

    # expected: {"filename": "...", "result": {...}}
    result = data.get("result")
    if not isinstance(result, dict):
        raise CVisionAPIError("Unexpected response shape: missing 'result'")

    _raise_if_error(result)
    return data
```

---

## 6) Common Pitfalls (الأخطاء اللي بتسبب integration failures)

1) **اختيار نسخة API غلط**
- لو انت مشغّل `app/main.py` بدل `code/app.py` هتلاقي endpoints مختلفة.

2) **اسم حقل الملف غلط**
- الصحيح: `cv_file`
- لو بعت `file` أو `cv` هتفشل.

3) **إرسال `job_text` في body بدل query**
- في `/analyze-upload` لازم `job_text` يبقى query parameter.

4) **الاعتماد على HTTP status بس**
- لازم تشيك وجود `error` في الـJSON.

---

## 7) نسخة بديلة موجودة في الريبو (Not Recommended unless you explicitly use it)

> دي للتوثيق بس عشان لو حد شغّلها بالغلط.

### 7.1 Alternative Entry point
**`app/main.py`**

### 7.2 Endpoints
- `POST /analyze`
  - **Content-Type:** `application/x-www-form-urlencoded` (Form)
  - Fields: `cv_text` (Form), `job_text` (Form)

- `POST /analyze-pdf`
  - **Content-Type:** `multipart/form-data`
  - File field name: `cv`
  - Form field: `job_text`

### 7.3 Output quirk
- `lexical_score`, `semantic_score`, `skills_score`, `experience_score` غالبًا من 0 → 1
- `final_score` من 0 → 100

**لو الـintegrator agent هدفه “بدون أخطاء”**: خليه يلتزم بالـPrimary API (code/app.py) عشان الـcontract أوضح ومتسق.

---

## 8) Quick Checklist (Copy/Paste)

1) تأكد أي API شغّال:
  - `GET /` بيرجع `{ "message": "CVision API is running 🚀" }` → Primary (`code/app.py`).
  - `GET /` بيرجع 404 → غالبًا Alternate (`app/main.py`).
2) `/analyze`:
  - ابعت JSON body فيه `cv_text` و `job_text`.
3) `/analyze-upload`:
  - ابعت `job_text` كـquery param.
  - ابعت الملف باسم `cv_file` (multipart).
4) اعتبر أي JSON فيه `error` = failure حتى لو HTTP 200.
5) اعمل timeouts: 30s للنصوص، 60s للملفات (قابلة للتعديل حسب بيئتك).
