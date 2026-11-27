# components/cards – Documentation

## 1. Folder Overview
The `components/cards/` folder contains client-side interactive widgets for **ClinicOCR's** Dashboard quick actions and the **Patients** management directory (`Add`, `Edit`, `Delete`, `Search`, and patient card grids).

---

## 2. Files Explanation

### dashboard-actions.tsx

**Purpose:**
Renders the Dashboard header action buttons (**Add Patient** and **Quick Upload**) and coordinates the embedded `PatientFormDialog` modal (`DashboardActions`).

**Why is it needed?**
`app/dashboard/page.tsx` is a Next.js Server Component and cannot hold React `useState` for modal open/close state. Extracting `DashboardActions` into a small `"use client"` boundary keeps the dashboard page server-rendered while enabling instant modal patient registration right from the home screen.

**How does it work?**
- **Component Responsibility:** Trigger modal patient creation or navigate to `/upload`, and refresh server dashboard metrics once a new patient is saved.
- **Props:** None.
- **State & Hooks:** Uses `useState(false)` (`open` modal state) and `useRouter()` (`next/navigation`).
- **Event Handlers:** Clicking **Add Patient** sets `open = true`; `onSuccess` calls `router.refresh()` so the **Total Patients** card re-fetches updated server data.
- **Rendering & Child Components:** Renders `<Button variant="outline">` for **Add Patient**, `<Button asChild><Link href="/upload">` for **Quick Upload**, and `<PatientFormDialog>`.

**Important Components:**
- `DashboardActions()`: Client toolbar component.

**Inputs and Outputs:**
- **Inputs:** None (reads no props).
- **Outputs:** Action buttons + modal `<PatientFormDialog>` UI; triggers `router.refresh()` on patient creation.

**Dependencies:**
- `react` (`useState`)
- `next/link` (`Link`)
- `next/navigation` (`useRouter`)
- `lucide-react` (`Upload`, `UserPlus`)
- `@/components/ui/button` (`Button`)
- `@/components/forms/patient-form-dialog` (`PatientFormDialog`)

**Integration:**
Mounted directly in `app/dashboard/page.tsx`. Opens `PatientFormDialog`, which invokes `createPatientAction`.

**Execution Flow:**
1. User clicks **Add Patient** on `/dashboard`.
2. `open` becomes `true`, displaying `PatientFormDialog`.
3. User submits valid patient form; `onSuccess` fires `router.refresh()`.
4. `DashboardPage` re-runs on server and increments **Total Patients**.

---

### patients-client.tsx

**Purpose:**
Implements the interactive `/patients` directory screen (`PatientsClient`) featuring live search filtering by patient name or phone number, patient summary cards, create/edit modal integration, and cascading patient deletion.

**Why is it needed?**
Clinicians need instant search across registered patients, quick edit/delete controls, and one-click links to open a patient's history or upload a prescription pre-associated with that patient.

**How does it work?**
- **Component Responsibility:** Manages local client list state synchronized with server mutations, real-time query filtering, delete confirmation, and Add/Edit dialog orchestration.
- **Props (`PatientsClientProps`):** `initialPatients: Patient[]` fetched by `app/patients/page.tsx`.
- **State Management & Hooks:**
  - `useRouter()` (`router`)
  - `patients`: `useState<Patient[]>(initialPatients)`
  - `query`: `useState("")` for instant name/phone filter
  - `dialogOpen`: `useState(false)`
  - `editingPatient`: `useState<Patient | null>(null)` (`null` for Create, `Patient` for Edit)
  - `deletingId`: `useState<string | null>(null)` (disables delete button while request is in flight)
- **Event Handlers & Server Actions:**
  - `handleSuccess(saved)`: Upserts `saved` into `patients` state (replaces on edit, prepends on create) and calls `router.refresh()`.
  - `handleDelete(patient)`: Shows `window.confirm` warning about cascade-deleting prescriptions, calls `deletePatientAction(patient.id)` from `@/actions/patients`, shows Sonner toast, removes from local state, and runs `router.refresh()`.
- **Rendering Logic & Child Components:** Displays search `<Input>`, empty-state `<Card>` when `filtered.length === 0`, or responsive 3-column grid of `<Card>` items with `<Badge>` (`age yrs • gender`), Edit/Delete `<Button>`s, **History** link (`/patients/${patient.id}`), **Upload Rx** link (`/upload?patientId=${patient.id}`), and `<PatientFormDialog>`.

**Important Components:**
- `PatientsClient({ initialPatients }: PatientsClientProps)`.

**Inputs and Outputs:**
- **Inputs:** `initialPatients: Patient[]`.
- **Outputs:** Interactive searchable card grid + toast notifications + server mutations (`deletePatientAction`).

**Dependencies:**
- `react` (`useState`)
- `next/link` (`Link`)
- `next/navigation` (`useRouter`)
- `lucide-react` (`Search`, `UserPlus`, `Pencil`, `Trash2`, `Phone`, `User`, `FileText`, `Upload`)
- `sonner` (`toast`)
- `@/components/ui/button`, `input`, `card`, `badge`
- `@/components/forms/patient-form-dialog` (`PatientFormDialog`)
- `@/actions/patients` (`deletePatientAction`)
- `@/utils/cn` (`formatDate`)
- `@/types` (`Patient`)

**Integration:**
Hydrated by `app/patients/page.tsx`. Routes into `app/patients/[id]/page.tsx` and `app/upload/page.tsx?patientId=...`.

**Execution Flow:**
1. Receives `initialPatients` from `PatientsPage`.
2. User types in search bar → `filtered` recomputes case-insensitively on `name` or `phone`.
3. Clicking **Add Patient** sets `editingPatient = null` and opens `PatientFormDialog`; clicking edit icon passes that `Patient` row.
4. Clicking trash icon confirms with user, invokes `deletePatientAction`, removes patient card optimistically after success, and refreshes server caches.
