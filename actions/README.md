# actions – Documentation

## 1. Folder Overview
The `actions/` folder contains Next.js **Server Actions** (`"use server"`) that act as the write and search mutation boundary between Client Components and the persistence layer (`lib/data.ts`). Every action validates inputs using **Zod**, catches errors cleanly to return typed discriminated unions (`{ ok: true, ... } | { ok: false, error }`), and triggers targeted Next.js cache revalidation (`revalidatePath`).

---

## 2. Files Explanation

### patients.ts

**Purpose:**
Implements validated Server Actions for searching, creating, updating, and deleting patient records (`searchPatientsAction`, `createPatientAction`, `updatePatientAction`, `deletePatientAction`).

**Why is it needed?**
Client forms (`PatientFormDialog`) and management views (`PatientsClient`) need a secure server-side mutation boundary that enforces validation rules, updates PostgreSQL (or local fallback store), handles errors without crashing UI renders, and immediately refreshes cached Server Component routes.

**How does it work?**
Each mutation action validates incoming payloads against `patientSchema` via `.safeParse()`, delegates persistence to `@/lib/data`, revalidates affected App Router paths (`/dashboard`, `/patients`, `/upload`, `/patients/[id]`, `/prescriptions`), and returns a structured `{ ok: true, patient }` or `{ ok: false, error }` response object.

**Important Functions & Schemas:**
- `patientSchema` (Zod): Validates `name` (trimmed, min 2 chars), `age` (coerced integer, `0–130`), `gender` (`"Male" | "Female" | "Other"`), and `phone` (trimmed, `7–20` chars). Note: The client dialog `PatientFormDialog` further restricts UI age input to `min(1)`, while the server action permits `0–130`.
- `PatientFormValues`: TypeScript type inferred from `patientSchema`.
- `searchPatientsAction(query?: string)`: Delegates directly to `listPatients(query)`.
- `createPatientAction(values)`: Validates input, calls `createPatient(parsed.data)`, revalidates `/dashboard`, `/patients`, `/upload`.
- `updatePatientAction(id, values)`: Validates input, calls `updatePatient(id, parsed.data)`, handles missing patient (`"Patient not found"`), revalidates `/dashboard`, `/patients`, `/patients/${id}`.
- `deletePatientAction(id)`: Calls `deletePatient(id)` (which cascades to patient's prescriptions), handles missing patient, revalidates `/dashboard`, `/patients`, `/prescriptions`.

**Inputs and Outputs:**
- **Inputs:** `PatientFormValues` (`name`, `age`, `gender`, `phone`), patient `id: string`, or search `query?: string`.
- **Outputs:** `Promise<Patient[]>` for search; `{ ok: true, patient }`, `{ ok: true }`, or `{ ok: false, error: string }` for mutations.

**Dependencies:**
- `next/cache` (`revalidatePath`)
- `zod` (`z`)
- `@/lib/data` (`createPatient`, `deletePatient`, `listPatients`, `updatePatient`)

**Integration:**
- Called by `components/forms/patient-form-dialog.tsx` (`createPatientAction`, `updatePatientAction`).
- Called by `components/cards/patients-client.tsx` (`deletePatientAction`).

**Execution Flow:**
1. Client component invokes Server Action.
2. `patientSchema.safeParse(values)` validates input; invalid input returns `{ ok: false, error }` early.
3. `@/lib/data` executes Drizzle query (or local fallback JSON update).
4. `revalidatePath(...)` purges Next.js route caches so dashboard, patient list, upload selector, and detail pages show fresh data.
5. Typed success/failure object returned to caller for toast notifications and state updates.

---

### prescriptions.ts

**Purpose:**
Implements validated Server Actions for saving newly reviewed prescriptions, editing clinical fields/notes/tags, toggling the ⭐ `important` flag, and deleting prescription records (`savePrescriptionAction`, `updatePrescriptionAction`, `toggleImportantPrescriptionAction`, `deletePrescriptionAction`).

**Why is it needed?**
Enforces the doctor-in-the-loop requirement: OCR/AI results are never written to the database inside `/api/analyze`. Instead, records are persisted only when the doctor clicks save in the review UI, passing full doctor-edited fields through Zod validation here.

**How does it work?**
Validates complete prescription creation payloads with `savePrescriptionSchema` (requiring valid patient UUID, non-empty `image_url`, sanitized `medicines_json` array via `medicineSchema`, and optional `0–100` `ocr_confidence`), executes CRUD operations in `@/lib/data`, and revalidates all affected views.

**Important Functions & Schemas:**
- `medicineSchema` (Zod): Requires non-empty `name` and defaults `dosage` and `frequency` to `""`.
- `savePrescriptionSchema` (Zod): Validates `patient_id` (UUID), `image_url` (min 1), `raw_ocr`, `corrected_text`, `ai_summary`, `medicines_json`, `important_findings`, `doctor_notes`, `tags`, `important` (`boolean`), and nullable `ocr_confidence` (`0–100` integer or `null`).
- `SavePrescriptionInput`: TypeScript type inferred from `savePrescriptionSchema`.
- `savePrescriptionAction(input)`: Validates with `savePrescriptionSchema`, persists via `createPrescription`, revalidates `/dashboard`, `/prescriptions`, and `/patients/${patient_id}`.
- `updatePrescriptionAction(id, patch)`: Partially updates `corrected_text`, `ai_summary`, `medicines_json`, `important_findings`, `doctor_notes`, `tags`, or `important`; handles missing record; revalidates `/dashboard`, `/prescriptions`, `/prescriptions/${id}`, and `/patients/${updated.patient_id}`.
- `toggleImportantPrescriptionAction(id, important)`: Convenience wrapper calling `updatePrescriptionAction(id, { important })`.
- `deletePrescriptionAction(id, patientId)`: Deletes prescription via `deletePrescription(id)`, revalidates `/dashboard`, `/prescriptions`, and `/patients/${patientId}`.

**Inputs and Outputs:**
- **Inputs:** `SavePrescriptionInput`, prescription `id: string`, partial update `patch`, boolean `important`, and `patientId`.
- **Outputs:** `{ ok: true, prescription }`, `{ ok: true }`, or `{ ok: false, error: string }`.

**Dependencies:**
- `next/cache` (`revalidatePath`)
- `zod` (`z`)
- `@/lib/data` (`createPrescription`, `deletePrescription`, `updatePrescription`)

**Integration:**
- `savePrescriptionAction` is called from `components/upload/upload-client.tsx` when the doctor clicks **"Verify & Save Prescription"**.
- `updatePrescriptionAction`, `toggleImportantPrescriptionAction`, and `deletePrescriptionAction` are called from `components/prescription/prescription-detail-client.tsx`.

**Execution Flow:**
1. Client component submits reviewed or edited prescription fields.
2. For creation, `savePrescriptionSchema.safeParse` validates UUID, required image, and cleaned medicine entries.
3. `@/lib/data` inserts, updates, or deletes the record in Neon PostgreSQL or the local fallback store.
4. `revalidatePath` updates dashboard counts, search page, prescription detail page, and patient history page.
5. Returns structured `{ ok, prescription | error }` result for UI routing/feedback.
