# app/dashboard – Documentation

## 1. Folder Overview
The `app/dashboard/` folder implements the `/dashboard` route—**ClinicOCR's** clinic home screen displaying real-time patient/prescription summary counters, ⭐ important record totals, recent digitized uploads with medicine badges, and quick action triggers.

---

## 2. Files Explanation

### page.tsx

**Purpose:**
Server Component rendering the `/dashboard` overview page with KPI summary cards, quick action buttons (`DashboardActions`), and the **Recent Uploads** feed (up to 6 latest prescriptions).

**Why is it needed?**
Provides doctors and clinic staff an immediate operational overview upon opening the app, along with one-click shortcuts to register a patient, upload a prescription, or jump directly into recent records.

**How does it work?**
Marks `export const dynamic = "force-dynamic"` so metrics always reflect live database/store state on navigation. Awaits `getDashboardSummary()` on the server, renders a 3-column summary grid (**Total Patients**, **Total Prescriptions**, **Important Records**), and maps `summary.recentUploads` into clickable `<Link href="/prescriptions/{id}">` rows with `IMPORTANT` flags, timestamps (`formatDateTime`), truncated `ai_summary`, and up to 3 medicine `Badge` pills (highlighting uncertain `"Possibly ..."` medicines in `warning` amber and confirmed ones in `medical` blue, plus `+N more` overflow badge). Shows a clean empty state CTA if `recentUploads` is empty.

**Important Components / Exports:**
- `dynamic = "force-dynamic"`: Disables static pre-rendering to keep clinic metrics current.
- `DashboardPage()`: Async Next.js Server Component fetching `getDashboardSummary()` and rendering UI cards.

**Inputs and Outputs:**
- **Inputs:** Server-side call to `getDashboardSummary()`.
- **Outputs:** Rendered dashboard metrics cards, `DashboardActions` toolbar, and clickable recent prescriptions list.

**Dependencies:**
- `next/link` (`Link`)
- `lucide-react` (`Users`, `FileText`, `Star`, `Clock`, `ArrowRight`, `Upload`, `Pill`)
- `@/lib/data` (`getDashboardSummary`)
- `@/components/ui/card`, `badge`, `button`
- `@/components/cards/dashboard-actions` (`DashboardActions`)
- `@/utils/cn` (`formatDateTime`)

**Integration:**
- Reached from `/` redirect (`app/page.tsx`) and primary header navigation (`components/layout/app-shell.tsx`).
- Embeds client component `DashboardActions` for modal **Add Patient** creation (which triggers `router.refresh()`).
- Revalidated automatically by Server Actions in `actions/patients.ts` and `actions/prescriptions.ts`.

**Execution Flow:**
1. Request hits `/dashboard`; `DashboardLoading` streams first if suspended.
2. `DashboardPage` awaits `getDashboardSummary()` from `lib/data.ts`.
3. Renders metric cards (`totalPatients`, `totalPrescriptions`, `importantCount`).
4. Renders **Recent Uploads** empty state or mapped rows linking to `/prescriptions/[id]`.

---

### loading.tsx

**Purpose:**
Displays a matching layout skeleton (`DashboardLoading`) during App Router streaming navigation to `/dashboard`.

**Why is it needed?**
Eliminates blank white flashes or perceived navigation lag while `getDashboardSummary()` queries PostgreSQL.

**How does it work?**
Renders pulsing `<Skeleton />` placeholders matching the page header, action buttons, 3 summary KPI cards, and 4 recent upload rows.

**Important Components:**
- `DashboardLoading()`: Stateless skeleton fallback UI.

**Inputs and Outputs:**
- **Inputs:** None.
- **Outputs:** Animated loading skeleton matching `/dashboard` geometry.

**Dependencies:**
- `@/components/ui/card` (`Card`, `CardContent`, `CardHeader`)
- `@/components/ui/skeleton` (`Skeleton`)

**Integration:**
Automatically wrapped in a React `<Suspense>` boundary around `app/dashboard/page.tsx` by Next.js App Router.

**Execution Flow:**
1. User clicks **Dashboard** navigation link.
2. Next.js immediately displays `DashboardLoading` while the server streams `DashboardPage`.
3. Replaced seamlessly once `getDashboardSummary()` resolves.
