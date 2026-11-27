# app/prescriptions/[id] – Documentation

## 1. Folder Overview
The `app/prescriptions/[id]/` folder implements the dynamic Prescription Record Detail route (`/prescriptions/:id`). It lets doctors inspect the original scan alongside unmodified raw OCR text, edit clinical summaries/notes/tags, toggle ⭐ Important status, export a formatted PDF report, or delete the record.

---

## 2. Files Explanation

### page.tsx

**Purpose:**
Server Component loading a single `PrescriptionWithPatient` record by ID via `getPrescriptionById(id)` and handing it to `PrescriptionDetailClient`.

**Why is it needed?**
Performs server-side lookup (including 404 handling via `notFound()`) before hydrating the interactive review, editing, pinning, PDF export, and delete interface.

**How does it work?**
Awaits Next.js 15 async `params` (`params: Promise<{ id: string }>`), queries `getPrescriptionById(id)`, invokes `notFound()` if missing, and renders `<PrescriptionDetailClient prescription={prescription} />`.

**Important Components / Exports:**
- `dynamic = "force-dynamic"`
- `PrescriptionDetailPage({ params })`: Async Server Component loading the joined prescription record.

**Inputs and Outputs:**
- **Inputs:** Dynamic route `params` containing `id: string`.
- **Outputs:** `<PrescriptionDetailClient prescription={prescription} />` or Next.js 404 via `notFound()`.

**Dependencies:**
- `next/navigation` (`notFound`)
- `@/lib/data` (`getPrescriptionById`)
- `@/components/prescription/prescription-detail-client` (`PrescriptionDetailClient`)

**Integration:**
- Entry target after saving a new prescription in `UploadClient` (`router.push(/prescriptions/${id})`) as well as links from `DashboardPage`, `PatientDetailPage`, and `PrescriptionsSearchClient`.

**Execution Flow:**
1. Awaits `{ id } = await params`.
2. Calls `getPrescriptionById(id)`.
3. Invokes `notFound()` if `null`.
4. Renders `<PrescriptionDetailClient>` with serialized prescription + patient data.

---

### loading.tsx

**Purpose:**
Displays a two-column split skeleton (`PrescriptionDetailLoading`) mirroring the Original/Raw OCR panel on the left and Medicines/Clinical Text cards on the right.

**Why is it needed?**
Provides immediate visual structure during navigation to `/prescriptions/[id]`, especially since the page fetches prescription records and loads client-side PDF generation dependencies.

**How does it work?**
Renders header action skeletons plus a `lg:grid-cols-12` 5-column / 7-column card skeleton layout.

**Important Components:**
- `PrescriptionDetailLoading()`: Stateless skeleton fallback UI.

**Inputs and Outputs:**
- **Inputs:** None.
- **Outputs:** Animated 12-column detail layout skeleton.

**Dependencies:**
- `@/components/ui/skeleton` (`Skeleton`)
- `@/components/ui/card` (`Card`, `CardContent`, `CardHeader`)

**Integration:**
Automatically streamed by Next.js while `app/prescriptions/[id]/page.tsx` resolves.

**Execution Flow:**
1. Navigation to `/prescriptions/[id]` starts.
2. `PrescriptionDetailLoading` shows immediately until `PrescriptionDetailPage` finishes loading.
