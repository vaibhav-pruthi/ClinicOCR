# components/prescription – Documentation

## 1. Folder Overview
The `components/prescription/` folder contains the client components for inspecting, editing, exporting, and searching saved prescription records (`PrescriptionDetailClient` and `PrescriptionsSearchClient`).

---

## 2. Files Explanation

### prescription-detail-client.tsx

**Purpose:**
Renders the `/prescriptions/[id]` inspection and editing workspace (`PrescriptionDetailClient`), allowing doctors to view the original prescription photo and unmodified raw OCR text side-by-side with prescribed medicines, findings, and editable clinical text/notes/tags, plus toggle ⭐ Important, export a PDF, or delete the record.

**Why is it needed?**
Even after saving a prescription, clinicians frequently add follow-up notes, refine tags, mark critical cases as Important, print/download a PDF copy, or audit the original photo/raw OCR output.

**How does it work?**
- **Component Responsibility:** Interactive record inspection, optimistic Important toggling, inline editing of clinical text/summary/notes/tags, PDF generation, and permanent deletion.
- **Props (`PrescriptionDetailClientProps`):** `prescription: PrescriptionWithPatient`.
- **State Management & Hooks:**
  - `useRouter()` (`router`)
  - `rx`: `useState(initial)` (current prescription state, updated optimistically on Important toggle)
  - Editable form states: `correctedText`, `aiSummary`, `doctorNotes`, `tagsText` (comma-joined string)
  - `saving`: `useState(false)`
- **Event Handlers & Actions:**
  - `handleToggleImportant`: Optimistically flips `rx.important`, calls `toggleImportantPrescriptionAction(rx.id, nextVal)`, rolls back with error toast on failure, or refreshes router on success.
  - `handleSaveEdits`: Splits `tagsText` by commas, trims blanks, invokes `updatePrescriptionAction(rx.id, { corrected_text, ai_summary, doctor_notes, tags })`, updates local `rx`, shows toast, and calls `router.refresh()`.
  - `handleDelete`: Prompts `window.confirm`, calls `deletePrescriptionAction(rx.id, rx.patient_id)`, and navigates back to `/patients/${rx.patient_id}`.
  - **PDF Export handler:** Passes `{ ...rx, corrected_text: correctedText, ai_summary: aiSummary, doctor_notes: doctorNotes }` to `exportPrescriptionPdf` (`lib/pdf.ts`) so unsaved edits in textareas are also included when exporting.
- **Rendering & Child Components:**
  - Header with Back link to patient history, ⭐ Important badge, OCR confidence badge (`>=80` success, `>=60` medical, `<60` warning), patient metadata, and action buttons.
  - Left column (`lg:col-span-5`): `<Tabs>` switching between **Original Image** (`<img>`) and monospace scrollable **Raw OCR Output**.
  - Right column (`lg:col-span-7`): **Prescribed Medicines** badges + dosage/frequency list, optional **Important Findings** callout, and editable **Clinical Text & Doctor Notes** form (`<Textarea>`, `<Input>`, `<Button>`).

**Important Components:**
- `PrescriptionDetailClient({ prescription: initial }: PrescriptionDetailClientProps)`

**Inputs and Outputs:**
- **Inputs:** `PrescriptionWithPatient` loaded by `app/prescriptions/[id]/page.tsx`.
- **Outputs:** Updates via `actions/prescriptions.ts`, client-side PDF download via `exportPrescriptionPdf`, and route redirects on delete.

**Dependencies:**
- `react` (`useState`), `next/link`, `next/navigation` (`useRouter`)
- `lucide-react`, `sonner` (`toast`)
- `@/components/ui/button`, `card`, `badge`, `textarea`, `input`, `label`, `tabs`
- `@/actions/prescriptions` (`deletePrescriptionAction`, `toggleImportantPrescriptionAction`, `updatePrescriptionAction`)
- `@/lib/pdf` (`exportPrescriptionPdf`), `@/utils/cn` (`formatDateTime`)
- `@/types` (`PrescriptionWithPatient`)

**Integration:**
Hydrated by `app/prescriptions/[id]/page.tsx` and linked from Dashboard, Patient History, Prescriptions Search, and Upload Save redirect.

**Execution Flow:**
1. Renders read-only Original Image / Raw OCR tabs on left and editable fields + medicines on right.
2. **Mark Important** toggles DB flag optimistically.
3. **Export PDF** builds A4 report with latest edited fields.
4. **Save Changes** validates/saves edits via `updatePrescriptionAction` and refreshes server data.
5. **Delete** removes record and redirects to `/patients/${rx.patient_id}`.

---

### prescriptions-search-client.tsx

**Purpose:**
Implements the global multi-criteria prescription search interface (`PrescriptionsSearchClient`) supporting real-time combined filtering across patient name, phone number, prescribed medicine name, and exact date.

**Why is it needed?**
Clinics need to find past prescriptions quickly across all patients—for example, recalling every patient prescribed a specific antibiotic on a given day or looking up a record by partial phone number.

**How does it work?**
- **Component Responsibility:** Provides 4 simultaneous filter inputs (`patientName`, `phone`, `medicine`, `date`), clear-filters button, and clickable result cards.
- **Props (`PrescriptionsSearchClientProps`):** `initialPrescriptions: PrescriptionWithPatient[]`.
- **State & Hooks:**
  - `patientName`, `phone`, `medicine`, `date` states (`useState("")`)
  - `useMemo`: Filters `initialPrescriptions` using logical AND across active filters—case-insensitive substring match for `patient.name`, `patient.phone`, and `medicines_json[].name`, plus exact `YYYY-MM-DD` prefix match on `rx.created_at.slice(0, 10)`.
- **Event Handlers:** `onChange` bindings on each `<Input>` and a **Clear Filters** `<Button>` rendered when `hasFilters` is `true`.
- **Rendering & Child Components:**
  - 4-column search card (`Search`, `Phone`, `Medicine`, `Date` `<Input type="date">`).
  - Empty state `<Card>` when `filtered.length === 0`.
  - Clickable result `<Link href="/prescriptions/${rx.id}">` rows displaying patient name, phone, ⭐ Important badge, formatted timestamp, truncated `ai_summary`, medicine `<Badge>` pills (`warning` for `"Possibly..."` names, `medical` otherwise), and clinical tags.

**Important Components:**
- `PrescriptionsSearchClient({ initialPrescriptions }: PrescriptionsSearchClientProps)`

**Inputs and Outputs:**
- **Inputs:** `initialPrescriptions: PrescriptionWithPatient[]` from `app/prescriptions/page.tsx`.
- **Outputs:** Filtered list of prescription cards linking to `/prescriptions/[id]`.

**Dependencies:**
- `react` (`useMemo`, `useState`), `next/link` (`Link`)
- `lucide-react` (`Search`, `Star`, `Pill`, `Calendar`, `Phone`, `FileText`, `X`)
- `@/components/ui/input`, `button`, `card`, `badge`
- `@/utils/cn` (`formatDateTime`)
- `@/types` (`PrescriptionWithPatient`)

**Integration:**
Hydrated by `app/prescriptions/page.tsx` and routes directly into `app/prescriptions/[id]/page.tsx`.

**Execution Flow:**
1. Receives full joined prescription list from server.
2. User enters one or more filter criteria (`patientName`, `phone`, `medicine`, `date`).
3. `useMemo` recalculates matching subset instantaneously in browser memory.
4. Clicking any card navigates to `/prescriptions/[id]`.
