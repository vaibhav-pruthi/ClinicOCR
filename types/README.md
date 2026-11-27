# types – Documentation

## 1. Folder Overview
The `types/` folder acts as the centralized TypeScript type and domain-contract layer for **ClinicOCR**. It exists so that database adapters, Server Actions, API routes, OCR/AI pipeline modules, and React client components all share identical, compile-time-verified data structures for patients, prescriptions, image quality diagnostics, and OCR results.

---

## 2. Files Explanation

### index.ts

**Purpose:**
Defines and exports all shared TypeScript interfaces and type aliases representing core clinical entities (`Patient`, `Prescription`, `MedicineItem`), joined views (`PrescriptionWithPatient`), AI extraction payloads (`GeminiStructuredOutput`), and OCR/quality analysis models (`ImageQualityReport`, `OcrConfidenceLevel`, `OcrWordInfo`, `OcrAnalysisResult`).

**Why is it needed?**
Without a single shared contract file, front-end forms, Server Actions, API JSON payloads, and Drizzle database mappers could easily drift out of sync (for example, renaming `medicines_json` or changing the fields inside a medicine item). Centralizing types catches contract mismatches during `npm run typecheck` and builds.

**How does it work?**
The file contains pure TypeScript `interface` and `type` declarations with zero runtime JavaScript output. Dates passed across the Next.js Server-to-Client boundary are typed as ISO `string` values (`created_at: string`) rather than `Date` objects so they serialize cleanly between Server Components/Actions and Client Components.

**Important Types / Interfaces:**
- `MedicineItem`: Represents a single prescribed drug with `name`, `dosage`, and `frequency` string fields.
- `Patient`: Canonical patient profile (`id`, `name`, `age`, `gender`, `phone`, `created_at`).
- `Prescription`: Full digitized prescription record storing `patient_id`, `image_url`, `raw_ocr`, `corrected_text`, `ai_summary`, `medicines_json`, `important_findings`, `doctor_notes`, `tags`, `important`, `ocr_confidence` (`number | null`), and `created_at`.
- `PrescriptionWithPatient`: Extends `Prescription` with a nested `patient: Patient` object for list, search, and detail views.
- `GeminiStructuredOutput`: Exact JSON contract returned by Google Gemini refinement (`corrected_text`, `summary`, `medicines`, `important_findings`, `tags`).
- `ImageQualityReport`: Pre-OCR image quality assessment containing a `0–100` `score`, `width`, `height`, and structured `warnings` of type `"blurry" | "low_lighting" | "cropped" | "tilted"`.
- `OcrConfidenceLevel`: Union type classifying OCR score reliability as `"Excellent" | "Good" | "Needs Review"`.
- `OcrWordInfo`: Single recognized OCR token (`text` and numeric `confidence`).
- `OcrAnalysisResult`: Combined OCR and image quality payload (`raw_ocr`, `confidence_score`, `confidence_level`, `uncertain_words`, `words`, `quality`, optional `preprocessed_preview_url`).

**Inputs and Outputs:**
- **Inputs:** None (compile-time definitions only).
- **Outputs:** Exported TypeScript interfaces and union types consumed via `import type { ... } from "@/types"`.

**Dependencies:**
- None (no internal or external imports).

**Integration:**
Used across virtually every layer of the application:
- `db/schema.ts` imports `MedicineItem` to strongly type JSON columns (`$type<MedicineItem[]>()`).
- `lib/data.ts` and `lib/fallback-store.ts` return `Patient`, `Prescription`, and `PrescriptionWithPatient`.
- `lib/ocr/preprocess.ts`, `lib/ocr/tesseract.ts`, and `lib/ocr/gemini.ts` return `ImageQualityReport`, `OcrConfidenceLevel`, `OcrWordInfo`, and `GeminiStructuredOutput`.
- `lib/pdf.ts` accepts `PrescriptionWithPatient`.
- UI components (`components/cards/*`, `components/forms/*`, `components/prescription/*`, `components/upload/*`) type props and state with these interfaces.

**Execution Flow:**
1. Imported at compile time via TypeScript (`@/*` path alias mapped to `./types`).
2. Enforces shape validation across DB row mappers (`toPatient`, `toPrescription`), API JSON responses, Server Action signatures, and UI props.
3. Erased completely during Next.js / TypeScript compilation with zero runtime overhead.
