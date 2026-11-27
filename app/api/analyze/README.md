# app/api/analyze – Documentation

## 1. Folder Overview
The `app/api/analyze/` folder contains the core prescription digitization endpoint (`POST /api/analyze`). It orchestrates image optimization/storage, image preprocessing, Tesseract OCR extraction, and Google Gemini structured clinical parsing in one HTTP request—returning results for doctor verification without saving to the database automatically.

---

## 2. Files Explanation

### route.ts

**Purpose:**
Handles `POST /api/analyze` multipart image uploads, executes the full preprocessing → OCR → AI pipeline, and returns the image URL, preprocessed preview, quality report, unmodified raw OCR metrics, and structured Gemini output as JSON.

**Why is it needed?**
Browser uploads binary `File` objects (`multipart/form-data`) to a server runtime where Node-native libraries (`sharp`, `tesseract.js`) and secret server environment keys (`GEMINI_API_KEY`) can run securely off the client.

**How does it work?**
- **HTTP Method:** `POST`
- **Request Body (`multipart/form-data`):** Expects a `file` field (`File` instance) with MIME type in `ALLOWED_TYPES` (`image/jpeg`, `image/jpg`, or `image/png`).
- **Validation:** Returns HTTP `400` if `file` is missing or if `file.type.toLowerCase()` is not JPEG/PNG.
- **Business Logic Pipeline:**
  1. Converts uploaded `File` into Node `Buffer`.
  2. Runs `storePrescriptionImage` and `preprocessPrescriptionImage` concurrently via `Promise.all`.
  3. Passes `preprocessed.processedBuffer` into `runTesseractOcr`.
  4. Passes `ocr.raw_ocr` into `refineOcrWithGemini`.
- **Database Interactions:** None directly. Preserves ClinicOCR's strict doctor-in-the-loop rule: nothing is inserted into PostgreSQL until the physician reviews and clicks save via `savePrescriptionAction`.
- **Response Structure (HTTP `200` JSON):**
  - `image_url`: Optimized data URL or `/uploads/...` path.
  - `preprocessed_preview_url`: Base64 PNG preview of the OCR-enhanced image.
  - `quality`: `ImageQualityReport` (`score`, `warnings`, `width`, `height`).
  - `ocr`: `{ raw_ocr, confidence_score, confidence_level, uncertain_words }`.
  - `ai`: `GeminiStructuredOutput` (`corrected_text`, `summary`, `medicines`, `important_findings`, `tags`).
  - `used_ai_fallback`: Boolean indicating whether Gemini fallback ran.
  - `warning`: Optional warning string (nullable).
- **Error Handling:** Catches unexpected runtime errors and returns HTTP `500` with `{ error: string }`. Gemini model failures are handled non-fatally inside `refineOcrWithGemini` so raw OCR is still returned.

**Important Functions:**
- `POST(request: Request)`: Route handler orchestrating validation, storage, preprocessing, OCR, and AI refinement.

**Inputs and Outputs:**
- **Inputs:** HTTP `POST` request with `FormData` containing `file`.
- **Outputs:** JSON `NextResponse` (`200` analysis payload, `400` validation error, or `500` unexpected failure).

**Dependencies:**
- `next/server` (`NextResponse`)
- `@/lib/storage` (`storePrescriptionImage`)
- `@/lib/ocr/preprocess` (`preprocessPrescriptionImage`)
- `@/lib/ocr/tesseract` (`runTesseractOcr`)
- `@/lib/ocr/gemini` (`refineOcrWithGemini`)

**Integration:**
Invoked via `fetch("/api/analyze", { method: "POST", body: fd })` when the doctor clicks **"Analyze Prescription"** in `components/upload/upload-client.tsx`.

**Execution Flow:**
1. Parse `request.formData()` and validate `file` presence and MIME type (`400` on failure).
2. Read image bytes into `Buffer`.
3. Concurrently optimize/store original image (`storePrescriptionImage`) and preprocess grayscale/contrast PNG (`preprocessPrescriptionImage`).
4. Run Tesseract OCR (`runTesseractOcr`) on preprocessed buffer.
5. Refine extracted raw text with Gemini (`refineOcrWithGemini`).
6. Return combined JSON payload to `UploadClient` for doctor inspection and editing.
