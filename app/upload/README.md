# app/upload – Documentation

## 1. Folder Overview
The `app/upload/` folder implements the Prescription Upload, AI Analysis, and Doctor Verification route (`/upload`). It enables clinicians to choose or register a patient, upload a prescription photo, inspect automated image quality + raw OCR output, edit structured AI findings, and save verified records.

---

## 2. Files Explanation

### page.tsx

**Purpose:**
Server Component loading the current patients list and reading an optional `?patientId=` query parameter so `UploadClient` starts with the patient list ready and optionally pre-selected.

**Why is it needed?**
Clinicians frequently click **Upload Rx** directly from a patient card (`/patients`) or patient history page (`/patients/[id]`). Reading `searchParams` on the server pre-selects that patient immediately on render without extra client fetches.

**How does it work?**
Marks `export const dynamic = "force-dynamic"`, runs `searchParams` and `listPatients()` concurrently using `Promise.all`, and renders `<UploadClient initialPatients={patients} defaultPatientId={patientId} />`.

**Important Components / Exports:**
- `dynamic = "force-dynamic"`
- `UploadPage({ searchParams })`: Async Server Component reading `{ patientId }` from `Promise<{ patientId?: string }>` and fetching `listPatients()`.

**Inputs and Outputs:**
- **Inputs:** URL query `searchParams` (`patientId?: string`), server call `listPatients()`.
- **Outputs:** `<UploadClient initialPatients={patients} defaultPatientId={patientId} />`.

**Dependencies:**
- `@/lib/data` (`listPatients`)
- `@/components/upload/upload-client` (`UploadClient`)

**Integration:**
- Linked from `AppShell` (**Upload Rx** / **New Prescription**), `DashboardActions` (**Quick Upload**), `PatientsClient` (**Upload Rx** with `?patientId`), and `PatientDetailPage` (**Upload Prescription** with `?patientId`).

**Execution Flow:**
1. Request arrives at `/upload` (optionally with `?patientId=...`).
2. `UploadPage` awaits `searchParams` and `listPatients()` in parallel.
3. Passes `initialPatients` and `defaultPatientId` to `<UploadClient>`.

---

### loading.tsx

**Purpose:**
Displays a 12-column split skeleton (`UploadLoading`) matching the upload/patient selection panel and image preview/OCR card.

**Why is it needed?**
Gives responsive visual feedback while `listPatients()` resolves on route navigation to `/upload`.

**How does it work?**
Renders title skeletons above a `lg:grid-cols-12` grid with 5-col form skeletons and 7-col preview box skeleton.

**Important Components:**
- `UploadLoading()`: Stateless loading skeleton UI.

**Inputs and Outputs:**
- **Inputs:** None.
- **Outputs:** Animated two-column upload workflow skeleton.

**Dependencies:**
- `@/components/ui/skeleton` (`Skeleton`)
- `@/components/ui/card` (`Card`, `CardContent`, `CardHeader`)

**Integration:**
Bound automatically by Next.js App Router to `app/upload/page.tsx`.

**Execution Flow:**
1. User navigates to `/upload`.
2. `UploadLoading` displays immediately until `UploadPage` completes streaming.
