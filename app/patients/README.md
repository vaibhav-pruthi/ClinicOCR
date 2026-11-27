# app/patients – Documentation

## 1. Folder Overview
The `app/patients/` folder implements the patient directory route (`/patients`) and houses the nested dynamic patient detail/history route (`[id]/`). It provides doctors with fast patient listing, search, profile management, and entry points into each patient's longitudinal prescription history.

---

## 2. Files Explanation

### page.tsx

**Purpose:**
Server Component entry for `/patients` that fetches all patient records via `listPatients()` and hydrates the interactive `PatientsClient` UI.

**Why is it needed?**
Separates initial server-side database retrieval from client-side instant search filtering, add/edit modal state, and delete actions.

**How does it work?**
Uses `export const dynamic = "force-dynamic"` so patient additions or edits always load fresh from PostgreSQL/fallback storage, awaits `listPatients()`, and passes `initialPatients` as a prop to `<PatientsClient />`.

**Important Components / Exports:**
- `dynamic = "force-dynamic"`: Ensures fresh patient lists on every navigation/refresh.
- `PatientsPage()`: Async Server Component fetching `patients` and rendering `<PatientsClient initialPatients={patients} />`.

**Inputs and Outputs:**
- **Inputs:** Server call to `listPatients()`.
- **Outputs:** Rendered `<PatientsClient>` interactive patient directory.

**Dependencies:**
- `@/lib/data` (`listPatients`)
- `@/components/cards/patients-client` (`PatientsClient`)

**Integration:**
- Navigable from `AppShell` (**Patients**) and `DashboardPage` (**Manage patients**).
- Revalidated by `createPatientAction`, `updatePatientAction`, and `deletePatientAction` in `actions/patients.ts`.

**Execution Flow:**
1. Request hits `/patients`; Next.js streams `loading.tsx` while server work runs.
2. `PatientsPage` awaits `listPatients()`.
3. Passes serialized `Patient[]` array into `<PatientsClient>`.

---

### loading.tsx

**Purpose:**
Provides an immediate skeleton loading grid (`PatientsLoading`) while `/patients` fetches data on the server.

**Why is it needed?**
Gives responsive feedback during route transitions so clicking **Patients** feels instantaneous.

**How does it work?**
Renders header, search-bar, and 6-card grid `<Skeleton />` placeholders inside `<Card>` frames.

**Important Components:**
- `PatientsLoading()`: Stateless loading skeleton UI.

**Inputs and Outputs:**
- **Inputs:** None.
- **Outputs:** Pulsing 3-column card skeleton layout.

**Dependencies:**
- `@/components/ui/skeleton` (`Skeleton`)
- `@/components/ui/card` (`Card`, `CardContent`)

**Integration:**
Used automatically by Next.js App Router Suspense boundary for `app/patients/page.tsx`.

**Execution Flow:**
1. Route transition to `/patients` begins.
2. `PatientsLoading` renders immediately until `PatientsPage` completes.
