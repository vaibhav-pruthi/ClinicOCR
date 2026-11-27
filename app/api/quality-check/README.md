# app/api/quality-check – Documentation

## 1. Folder Overview
The `app/api/quality-check/` folder exposes a lightweight pre-OCR image diagnostic endpoint (`POST /api/quality-check`). It evaluates sharpness, brightness, resolution/cropping, and orientation metadata right after an image is selected—before the clinician runs full Tesseract + Gemini processing.

---

## 2. Files Explanation

### route.ts

**Purpose:**
Handles `POST /api/quality-check` image uploads and returns an `ImageQualityReport` scoring photo suitability (`10–100`) alongside actionable warnings.

**Why is it needed?**
Running Tesseract + Gemini takes several seconds. Instant quality feedback lets doctors spot blurry, dark, cropped, or rotated scans immediately upon selection and retake the photo if needed.

**How does it work?**
- **HTTP Method:** `POST`
- **Request Body (`multipart/form-data`):** Expects a `file` field (`File` instance).
- **Validation:** Returns HTTP `400` `{ error: "No image file provided" }` if `file` is not a `File`.
- **Business Logic:** Converts `file` to `Buffer`, calls `analyzeImageQuality(buffer)` (Sharp metadata + pixel channel statistics), and returns `{ quality }`.
- **Database Interactions:** None.
- **Response Structure (HTTP `200` JSON):** `{ quality: ImageQualityReport }`.
- **Error Handling:** Returns HTTP `500` with `{ error: string }` if Sharp fails to decode the buffer.

**Important Functions:**
- `POST(request: Request)`: Route handler parsing multipart upload and invoking `analyzeImageQuality`.

**Inputs and Outputs:**
- **Inputs:** HTTP `POST` `FormData` with `file`.
- **Outputs:** JSON `NextResponse` containing `{ quality }` (`200`) or `{ error }` (`400` / `500`).

**Dependencies:**
- `next/server` (`NextResponse`)
- `@/lib/ocr/preprocess` (`analyzeImageQuality`)

**Integration:**
Called automatically (non-blocking) inside `handleFileSelected` in `components/upload/upload-client.tsx` whenever the user chooses a JPG/JPEG/PNG file.

**Execution Flow:**
1. Parse `request.formData()` and verify `file instanceof File`.
2. Convert file bytes to Node `Buffer`.
3. Call `analyzeImageQuality(buffer)` to compute score and warnings.
4. Return `{ quality }` JSON response to `UploadClient`.
