# app/prescriptions – Documentation

## 1. Folder Overview
The `app/prescriptions/` folder implements the global Prescriptions Search route (`/prescriptions`) and holds the nested dynamic Prescription Detail route (`[id]/`). It enables cross-patient searching across all digitized prescriptions by patient name, phone number, medicine name, or date.

---

## 2. Files Explanation

### page.tsx

**Purpose:**
Server Component entry for `/prescriptions` that loads all prescriptions joined with patient records via `listPrescriptionsWithPatients()` and renders `PrescriptionsSearchClient`.

**Why is it needed?**
Preloads joined prescription + patient datasets on the server so `PrescriptionsSearchClient` can provide instant client-side multi-criteria filtering without round-trip delays per keystroke.

**How does it work?**
Configures `export const dynamic = "force-dynamic"`, awaits `listPrescriptionsWithPatients()` (which uses a single SQL `innerJoin` on PostgreSQL and sorts `important DESC, created_at DESC`), and passes `initialPrescriptions` to `<PrescriptionsSearchClient />`.

**Important Components / Exports:**
- `dynamic = "force-dynamic"`
- `PrescriptionsPage()`: Async Server Component fetching joined records and passing them to `PrescriptionsSearchClient`.

**Inputs and Outputs:**
- **Inputs:** Server call to `listPrescriptionsWithPatients()`.
- **Outputs:** `<PrescriptionsSearchClient initialPrescriptions={prescriptions} />`.

**Dependencies:**
- `@/lib/data` (`listPrescriptionsWithPatients`)
- `@/components/prescription/prescriptions-search-client` (`PrescriptionsSearchClient`)

**Integration:**
- Accessible from `AppShell` (**Prescriptions**) and `DashboardPage` (**Search all records** / **View all**).
- Revalidated by patient deletes and all prescription mutations (`actions/`).

**Execution Flow:**
1. User navigates to `/prescriptions`.
2. Next.js streams `loading.tsx` while server awaits `listPrescriptionsWithPatients()`.
3. `PrescriptionsSearchClient` receives initial records and renders multi-filter UI.

---

### loading.tsx

**Purpose:**
Displays a matching 4-input search bar + result cards skeleton (`PrescriptionsLoading`) while `/prescriptions` fetches joined data.

**Why is it needed?**
Maintains snappy route transitions during database queries.

**How does it work?**
Renders title skeletons, a 4-column filter bar `<Card>` skeleton, and 4 prescription result `<Card>` skeletons.

**Important Components:**
- `PrescriptionsLoading()`: Stateless skeleton fallback UI.

**Inputs and Outputs:**
- **Inputs:** None.
- **Outputs:** Pulsing search filter and card list placeholders.

**Dependencies:**
- `@/components/ui/skeleton` (`Skeleton`)
- `@/components/ui/card` (`Card`, `CardContent`)

**Integration:**
Paired with `app/prescriptions/page.tsx` via App Router Suspense.

**Execution Flow:**
1. Navigation to `/prescriptions` triggers `PrescriptionsLoading`.
2. Swapped cleanly once `PrescriptionsPage` resolves.
