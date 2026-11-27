# lib/ocr – Documentation

## 1. Folder Overview
The `lib/ocr/` folder implements **ClinicOCR's** core computer-vision, Optical Character Recognition (OCR), and AI clinical-structuring pipeline. It transforms raw uploaded prescription images into quality diagnostics, high-contrast OCR inputs, unmodified raw OCR text with word-level confidence scores, and strict JSON clinical summaries powered by Google Gemini.

---

## 2. Files Explanation

### preprocess.ts

**Purpose:**
Performs pre-OCR image quality diagnostics (`analyzeImageQuality`) and multi-stage image enhancement (`preprocessPrescriptionImage`) using **Sharp**.

**Why is it needed?**
Handwritten medical prescriptions photographed on phones often suffer from shadows, low contrast, rotation metadata, skew, or small resolution. Running Tesseract directly on raw photos degrades accuracy. Quality diagnostics also warn clinicians immediately upon file selection before running expensive OCR/AI calls.

**How does it work?**
- **`analyzeImageQuality`** reads image metadata and per-channel pixel statistics via `sharp(inputBuffer)` (`image.metadata()` and `image.stats()`) to calculate a `10–100` score and emit typed warnings:
  - `cropped` (`-25` pts): `width < 500 || height < 400`.
  - `low_lighting` (`-25` pts): `primaryChannel.mean < 75`.
  - `blurry` (`-25` pts): `primaryChannel.stdev < 28 || stats.entropy < 4.5`.
  - `tilted` (`-10` pts): `metadata.orientation > 1` or aspect ratio `width > height * 1.8`.
- **`preprocessPrescriptionImage`** runs `analyzeImageQuality` first, computes `targetWidth` (upscales images narrower than `1200px` up to `2×` capped at `1800px`, otherwise `1800px`), and chains Sharp operations:
  1. `.rotate()` — applies EXIF orientation automatically
  2. `.resize({ width: targetWidth, fit: "inside", withoutEnlargement: false })`
  3. `.grayscale()` — removes color distractions
  4. `.normalize()` — stretches histogram contrast
  5. `.median(3)` — reduces speckle noise
  6. `.clahe({ width: 32, height: 32, maxSlope: 3 })` — adaptive local contrast enhancement for uneven shadows
  7. `.sharpen({ sigma: 1.2 })` — crisp handwriting stroke edges
  8. `.png()` — lossless output buffer + `data:image/png;base64,...` preview URL

**Important Functions & Interfaces:**
- `PreprocessedImageResult`: `{ processedBuffer: Buffer; previewDataUrl: string; quality: ImageQualityReport }`.
- `analyzeImageQuality(inputBuffer: Buffer): Promise<ImageQualityReport>`.
- `preprocessPrescriptionImage(inputBuffer: Buffer): Promise<PreprocessedImageResult>`.

**Inputs and Outputs:**
- **Inputs:** Raw image bytes (`Buffer`).
- **Outputs:** `ImageQualityReport` (`score`, `warnings`, `width`, `height`) and `PreprocessedImageResult` (PNG buffer for Tesseract + base64 preview URL).

**Dependencies:**
- `sharp`
- `@/types` (`ImageQualityReport`)

**Integration:**
- `analyzeImageQuality` is called by `POST /api/quality-check` when a user picks a file in `UploadClient`.
- `preprocessPrescriptionImage` is called by `POST /api/analyze` before `runTesseractOcr`.

**Execution Flow:**
1. Load buffer in Sharp and extract `metadata()` and `stats()` concurrently.
2. Score quality from `100` downward based on resolution, brightness, stdev/entropy, and orientation/aspect ratio (clamped minimum `10`).
3. Resize, normalize, denoise (`median`), enhance local contrast (`clahe`), sharpen, and render PNG buffer + preview data URL.

---

### tesseract.ts

**Purpose:**
Executes **Tesseract.js** OCR (`"eng"`) on the preprocessed PNG image buffer, extracts unmodified raw OCR text, computes overall and word-level confidence metrics, and identifies low-confidence tokens (`runTesseractOcr`, `classifyConfidence`).

**Why is it needed?**
ClinicOCR's clinical safety design preserves raw OCR truth separately from AI corrections so doctors can audit uncertain words directly against the scan. `tesseract.js` runs offline using local `eng.traineddata` without sending image pixels to external OCR APIs.

**How does it work?**
Spawns a Tesseract English worker via `createWorker("eng")`, calls `worker.recognize(imageBuffer)`, extracts trimmed raw text and per-word confidence array inside a `try/finally` block that always calls `worker.terminate()`. Average confidence is calculated across valid words (falling back to page-level confidence if word tokens are absent), classified into `"Excellent"` (`>= 80`), `"Good"` (`>= 60`), or `"Needs Review"` (`< 60`), and words with punctuation-stripped length `>= 2` and confidence `< 65` are collected into `uncertain_words` (capped at `25` unique tokens).

**Important Functions & Interfaces:**
- `TesseractOcrOutput`: `{ raw_ocr, confidence_score, confidence_level, uncertain_words, words }`.
- `classifyConfidence(score: number): OcrConfidenceLevel`.
- `runTesseractOcr(imageBuffer: Buffer): Promise<TesseractOcrOutput>`.

**Inputs and Outputs:**
- **Inputs:** Preprocessed PNG `Buffer` from `preprocessPrescriptionImage`.
- **Outputs:** `Promise<TesseractOcrOutput>` containing `raw_ocr`, integer `confidence_score`, `confidence_level`, up to 25 `uncertain_words`, and `words: OcrWordInfo[]`.

**Dependencies:**
- `tesseract.js` (`createWorker`)
- `@/types` (`OcrConfidenceLevel`, `OcrWordInfo`)

**Integration:**
Called in `app/api/analyze/route.ts` immediately after `preprocessPrescriptionImage`. Its `raw_ocr` output is passed to `refineOcrWithGemini`, and its `uncertain_words` / `confidence_score` feed UI highlights in `components/upload/upload-client.tsx`.

**Execution Flow:**
1. Initialize `createWorker("eng")`.
2. Run `worker.recognize(imageBuffer)`.
3. Normalize `words` list and compute mean `confidence_score`.
4. Collect up to 25 unique uncertain words (`confidence < 65`, length `>= 2`).
5. Terminate worker in `finally` block and return `TesseractOcrOutput`.

---

### gemini.ts

**Purpose:**
Refines raw Tesseract OCR text into a strict, validated JSON clinical record (`corrected_text`, `summary`, `medicines`, `important_findings`, `tags`) using **Google Gemini** (`@google/genai`) with multi-model automatic failover and safe non-destructive fallback (`refineOcrWithGemini`).

**Why is it needed?**
Raw Tesseract output on handwritten prescriptions is noisy and unstructured. Doctors need clean, structured medication lists, dosage/frequency extraction, clinical summaries, and searchable tags—while strictly preventing AI hallucination. If Gemini is unconfigured, quota-limited, or temporarily unavailable (`503`), the app must gracefully fall back to preserving raw OCR for manual review rather than crashing or losing text.

**How does it work?**
- **AI Engine**: Uses `@google/genai` (`GoogleGenAI`) with `responseMimeType: "application/json"` and `temperature: 0.1`.
- **Input Checks**:
  1. Empty `rawOcr` → skips API call and returns empty structured payload (`usedFallback: true`, `"OCR returned empty text."`).
  2. Missing `GEMINI_API_KEY` → skips API call and returns `rawOcr` inside `corrected_text` with `"Needs Review"` tag (`usedFallback: true`).
- **Model Failover Cascade**: Deduplicates `process.env.GEMINI_MODEL` (default `"gemini-3.5-flash"`) followed by `["gemini-3.5-flash", "gemini-3.8-flash", "gemini-3-flash-preview", "gemini-3.1-flash-lite", "gemini-2.5-flash"]`. Note: While `.env.example` notes `gemini-2.5-flash` as an optional override example, `gemini.ts` defaults to `gemini-3.5-flash`. Each candidate is attempted sequentially with a `600ms` delay on error until one succeeds.
- **Prompt Structure (`SYSTEM_PROMPT`)**: Instructs Gemini to act as a medical document intelligence assistant returning ONLY JSON matching the exact 5-key schema, obeying strict rules: never hallucinate missing facts, preserve uncertain text, prefix unclear medicine names with `"Possibly "`, generate concise clinical tags only when supported, and omit markdown fences.
- **Output Parsing & Validation**: Strips accidental markdown code fences (` ```json ` / ` ``` `), runs `JSON.parse`, and validates structure and defaults via `geminiOutputSchema` (`zod`).
- **Complete Fallback**: If all candidate models fail, returns `usedFallback: true`, preserves `rawOcr` in `corrected_text`, sets summary notice, tags `"Needs Review"`, and attaches the last error message in `warning`.

**Important Functions, Constants & Interfaces:**
- `geminiOutputSchema`: Zod object enforcing default values on `corrected_text`, `summary`, `medicines[]`, `important_findings[]`, and `tags[]`.
- `SYSTEM_PROMPT`: Strict anti-hallucination clinical JSON instruction prompt.
- `GeminiRefinementResult`: `{ structured: GeminiStructuredOutput; usedFallback: boolean; warning?: string }`.
- `refineOcrWithGemini(rawOcr: string): Promise<GeminiRefinementResult>`.

**Inputs and Outputs:**
- **Inputs:** Raw OCR string (`rawOcr`), plus optional `GEMINI_API_KEY` and `GEMINI_MODEL` environment variables.
- **Outputs:** `Promise<GeminiRefinementResult>` containing Zod-validated `GeminiStructuredOutput`, `usedFallback` flag, and optional `warning`.

**Dependencies:**
- `@google/genai` (`GoogleGenAI`)
- `zod` (`z`)
- `@/types` (`GeminiStructuredOutput`)

**Integration:**
Called as the third stage of `POST /api/analyze` (`app/api/analyze/route.ts`). Its output populates the editable Doctor Review & Verification form in `components/upload/upload-client.tsx`.

**Execution Flow:**
1. Validate non-empty `rawOcr` and `GEMINI_API_KEY` presence.
2. Build deduplicated `modelCandidates` array starting with `GEMINI_MODEL || "gemini-3.5-flash"`.
3. Loop through candidate models calling `ai.models.generateContent` (`temperature: 0.1`, JSON MIME output).
4. Strip any residual markdown fences, parse JSON, and validate against `geminiOutputSchema`.
5. Return first valid result (`usedFallback: false`), or wait `600ms` and try next model.
6. If all models fail, return raw OCR preserved safely (`usedFallback: true`) with `warning` surfaced as a toast in the UI.
