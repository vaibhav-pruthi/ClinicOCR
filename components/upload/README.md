# components/upload – Documentation

## 1. Folder Overview
The `components/upload/` folder implements the complete client-side **Prescription Upload, Analysis, and Doctor-in-the-Loop Verification** studio (`UploadClient`) for **ClinicOCR**. It connects patient selection, pre-OCR image quality checks, `/api/analyze` OCR+Gemini execution, uncertain-word highlighting, structured medication editing, and manual verification before persistence.

---

## 2. Files Explanation

### upload-client.tsx

**Purpose:**
Drives the multi-step `/upload` experience (`UploadClient`): Step 1 (Select/Add Patient + Image upload + pre-OCR Image Quality Check), Step 2 (Tabbed preview of Original Image, Preprocessed OCR Image, and Raw OCR Text with low-confidence highlighting + confidence badge), and Step 3 (Full Doctor Review & Verification form saved only on explicit confirmation).

**Why is it needed?**
Automates prescription digitization while strictly enforcing doctor control: clinicians inspect raw OCR uncertainty highlights side-by-side with the scan, adjust medicines/dosage/frequency/tags/notes, optionally flag ⭐ Important, and decide whether to save or discard.

**How does it work?**
- **Component Responsibility:** Coordinates 3-step interactive digitization state, API calls (`/api/quality-check`, `/api/analyze`), inline modal patient creation, full editable medical form state, and `savePrescriptionAction` persistence.
- **Props (`UploadClientProps`):**
  - `initialPatients: Patient[]`
  - `defaultPatientId?: string` (pre-selected from `?patientId=` query param, falling back to `initialPatients[0]?.id || ""`)
- **State Management & Hooks:**
  - `useRouter()` (`router`)
  - Selection & Patient Modal: `patients`, `selectedPatientId`, `patientDialogOpen`
  - File & Quality Check: `file`, `localPreview` (`FileReader` data URL), `qualityCheck` (`ImageQualityReport | null`), `checkingQuality`
  - Analysis State: `analyzing`, `saving`, `analysis` (`AnalysisPayload | null`)
  - Doctor-Editable Review Fields: `correctedText`, `aiSummary`, `medicines` (`MedicineItem[]`), `findingsText` (newline-delimited string), `tagsText` (comma-delimited string), `doctorNotes`, `important` (`boolean`)
- **Helper Function (`renderHighlightedOcr(rawText, uncertainWords)`):** Tokenizes `rawText` on whitespace boundaries (`split(/(\s+)/)`), strips edge punctuation, matches tokens case-insensitively against `uncertainWords`, and wraps matches in amber `<mark title="Low OCR confidence — please verify">` highlights.
- **Event Handlers & API/Server Calls:**
  - `handleFileSelected(chosen)`: Validates MIME type (`image/jpeg`, `image/jpg`, `image/png`), resets prior analysis, generates browser preview via `FileReader`, and fires non-blocking `POST /api/quality-check` to display quality score (`0–100`), dimensions, and warnings.
  - `handleAnalyze()`: Checks `selectedPatientId` and `file`, sends `FormData` to `POST /api/analyze`, populates `analysis` and all editable fields from `payload.ai`, resets `doctorNotes`/`important`, and emits toast warning or success.
  - `handleSave()`: Filters empty medicine rows, parses newline `findingsText` and comma-separated `tagsText`, invokes `savePrescriptionAction(...)`, and redirects via `router.push(/prescriptions/${res.prescription.id})` on success.
  - Medicine list row handlers: Add row, edit `name`/`dosage`/`frequency` per row, delete row; **Discard** button clears `analysis` (`setAnalysis(null)`).
- **Rendering Logic & Child Components:**
  - Top 2-column grid (`lg:grid-cols-12`): Patient `<NativeSelect>` + **New Patient** trigger (`<PatientFormDialog>`), dashed image dropzone `<label>`, quality score callout card, **Analyze Prescription** `<Button>`, and right-hand `<Tabs>` showing Original Image, Preprocessed (OCR) image, and Raw OCR Text alongside `OCR Confidence: Excellent|Good|Needs Review (X%)` badge.
  - Conditional Step 3 **Doctor Review & Verification** `<Card>` rendered only once `analysis` exists: Important toggle, Corrected Text / Clinical Summary / Doctor Notes `<Textarea>` editors, Extracted Medicines badge strip + dynamic editable row grid, Important Findings & Tags inputs with live tag badge preview, and Discard / Verify & Save buttons.

**Important Functions & Components:**
- `AnalysisPayload`: Client response interface matching `/api/analyze` JSON.
- `renderHighlightedOcr(rawText, uncertainWords)`: Highlights uncertain OCR words inline.
- `UploadClient({ initialPatients, defaultPatientId }: UploadClientProps)`: Primary component.

**Inputs and Outputs:**
- **Inputs:** `initialPatients`, optional `defaultPatientId`, uploaded image `File`, and doctor edits.
- **Outputs:** `POST /api/quality-check` & `POST /api/analyze` requests, `savePrescriptionAction` DB mutation, and navigation to `/prescriptions/[id]`.

**Dependencies:**
- `react` (`useState`), `next/navigation` (`useRouter`), `lucide-react`, `sonner` (`toast`)
- `@/components/ui/button`, `card`, `input`, `label`, `textarea`, `badge`, `select`, `tabs`
- `@/components/forms/patient-form-dialog` (`PatientFormDialog`)
- `@/actions/prescriptions` (`savePrescriptionAction`)
- `@/types` (`ImageQualityReport`, `MedicineItem`, `OcrConfidenceLevel`, `Patient`)

**Integration:**
Mounted by `app/upload/page.tsx`. Integrates `PatientFormDialog` (auto-adding and auto-selecting newly created patients), both `/api/*` endpoints, and `savePrescriptionAction`.

**Execution Flow:**
1. Doctor opens `/upload` (with optional `?patientId=` pre-selected) or clicks **New Patient** to create one inline.
2. Doctor selects a JPG/JPEG/PNG file → instant `FileReader` preview + background `POST /api/quality-check` quality warnings.
3. Doctor clicks **Analyze Prescription** → `POST /api/analyze` runs storage, Sharp preprocessing, Tesseract OCR, and Gemini refinement → populates Raw OCR tabs and Step 3 Review fields.
4. Doctor inspects highlighted uncertain words and edits text, summary, medicines, findings, tags, doctor notes, and ⭐ Important flag.
5. Doctor clicks **Verify & Save Prescription** → `savePrescriptionAction` validates and persists record → redirects to `/prescriptions/[id]`.
