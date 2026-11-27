# app/patients/[id] – Documentation

## 1. Folder Overview
The `app/patients/[id]/` folder implements the dynamic Patient History route (`/patients/:id`). It displays an individual patient's demographic profile alongside their chronological, ⭐ important-first prescription timeline.

---

## 2. Files Explanation

### page.tsx

**Purpose:**
Server Component loading a specific patient (`getPatientById`) and all of their digitized prescriptions (`listPrescriptionsForPatient`), rendering patient demographics, quick upload link (`/upload?patientId={id}`), and clickable prescription cards.

**Why is it needed?**
Supports ClinicOCR's core objective of organizing prescriptions patient-wise so a doctor can inspect a patient's full medication history in seconds during a follow-up visit.

**How does it work?**
Awaits Next.js 15 async `params` (`params: Promise<{ id: string }>`), fetches the patient record via `getPatientById(id)`, invokes `notFound()` if missing, and then awaits `listPrescriptionsForPatient(id)` (which orders ⭐ important prescriptions at the top, followed by newest `created_at`). Maps prescriptions into cards showing Important badges, timestamp (`formatDateTime`), summary preview, medicine badges (`warning` for `"Possibly..."` prefixes, `medical` otherwise), and tags, or shows an empty-state upload CTA.

**Important Components / Exports:**
- `dynamic = "force-dynamic"`: Ensures edits/pinning/deletes reflect immediately.
- `PatientDetailPage({ params })`: Async Server Component loading profile and prescriptions and calling `notFound()` on invalid/deleted IDs.

**Inputs and Outputs:**
- **Inputs:** Dynamic route parameter `params` (`id: string`).
- **Outputs:** Patient header, **"Upload Prescription"** link preselecting `?patientId={id}`, and ordered prescription history cards (or Next.js 404 via `notFound()`).

**Dependencies:**
- `next/link` (`Link`)
- `next/navigation` (`notFound`)
- `lucide-react` (`ArrowLeft`, `Phone`, `Upload`, `Star`, `FileText`, `Calendar`, `Pill`)
- `@/lib/data` (`getPatientById`, `listPrescriptionsForPatient`)
- `@/components/ui/button`, `card`, `badge`
- `@/utils/cn` (`formatDate`, `formatDateTime`)

**Integration:**
- Linked from `PatientsClient` (**History** / patient name) and `PrescriptionDetailClient` (**Back to {patient.name}**).
- Links directly to `/prescriptions/[id]` and `/upload?patientId={patient.id}`.
- Revalidated by patient update/delete actions and prescription save/update/delete actions.

**Execution Flow:**
1. Awaits `{ id } = await params`.
2. Queries `getPatientById(id)`; calls `notFound()` if `null`.
3. Queries `listPrescriptionsForPatient(id)`.
4. Renders patient details + ⭐-prioritized prescription history cards.

---

### loading.tsx

**Purpose:**
Renders a matching patient-profile and prescription-list skeleton (`PatientDetailLoading`) while `/patients/[id]` loads.

**Why is it needed?**
Prevents layout shift and gives instant loading feedback when opening a patient's history.

**How does it work?**
Renders header title/badge/button skeletons above a card containing 3 rounded prescription row skeletons.

**Important Components:**
- `PatientDetailLoading()`: Stateless skeleton fallback UI.

**Inputs and Outputs:**
- **Inputs:** None.
- **Outputs:** Skeleton UI matching `PatientDetailPage`.

**Dependencies:**
- `@/components/ui/skeleton` (`Skeleton`)
- `@/components/ui/card` (`Card`, `CardContent`, `CardHeader`)

**Integration:**
Automatically displayed by Next.js while `app/patients/[id]/page.tsx` resolves server data.

**Execution Flow:**
1. Route transition to `/patients/[id]` begins.
2. `PatientDetailLoading` renders until `PatientDetailPage` finishes streaming.
