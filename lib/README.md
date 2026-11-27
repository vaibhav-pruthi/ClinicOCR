# lib – Documentation

## 1. Folder Overview
The `lib/` folder houses core server/client business logic, data-access abstractions, local preview fallback storage, image storage management, PDF report generation, and the AI/OCR pipeline (`lib/ocr/`). It keeps database queries, Sharp optimization, and external SDK calls decoupled from UI routes and React components.

---

## 2. Files Explanation

### data.ts

**Purpose:**
Serves as the unified data-access repository for all Patient and Prescription queries, mutations, filtering, and dashboard aggregation (`getDashboardSummary`), transparently switching between **Neon PostgreSQL (Drizzle ORM)** and the local JSON fallback store (`./fallback-store`).

**Why is it needed?**
Pages and Server Actions should not care whether the app is connected to Neon PostgreSQL or running in zero-config preview mode without `DATABASE_URL`. `data.ts` also encapsulates optimized SQL JOIN queries, type normalization (`Date` → ISO string), and dashboard metrics computation.

**How does it work?**
Every exported function checks `const db = getDb()`. When `db` is `null`, it delegates to the corresponding `local*` function in `lib/fallback-store.ts`. When PostgreSQL is active, it runs Drizzle queries with `ilike` search, `innerJoin` for combined prescription-patient records, and orders prescriptions by `important DESC, created_at DESC` so ⭐ important records always appear first.

**Important Functions:**
- `toPatient(row)` / `toPrescription(row)` (internal mappers): Convert Drizzle `Date` timestamps to ISO strings and safely normalize JSON array fields (`medicines_json`, `important_findings`, `tags`).
- `getSystemStatus()`: Returns `{ databaseConfigured, geminiConfigured }` for `app/layout.tsx` setup warning banners.
- `listPatients(query?)`: Fetches patients ordered newest-first; filters case-insensitively on `name` or `phone` using SQL `ilike` when `query` is non-empty.
- `getPatientById(id)`, `createPatient(input)`, `updatePatient(id, input)`, `deletePatient(id)`: Patient CRUD operations.
- `listPrescriptionsForPatient(patientId)`: Lists all prescriptions for one patient, ordered by `important DESC`, then `created_at DESC`.
- `listPrescriptionsWithPatients(filters?)`: Fetches prescriptions joined with their patient via `innerJoin` (or merges in memory in fallback mode) and filters in JS by `patientName`, `phone`, `medicine` name substring, and `date` (`YYYY-MM-DD`).
- `getPrescriptionById(id)`: Fetches a single `PrescriptionWithPatient` via `innerJoin`.
- `createPrescription(input)`, `updatePrescription(id, patch)`, `deletePrescription(id)`: Prescription CRUD mutations.
- `getDashboardSummary()`: Runs `listPatients()` and `listPrescriptionsWithPatients()` in parallel via `Promise.all` and computes `{ totalPatients, totalPrescriptions, importantCount, recentUploads }` (top 6 newest prescriptions).

**Inputs and Outputs:**
- **Inputs:** IDs, filter criteria (`patientName`, `phone`, `medicine`, `date`), and create/update DTOs.
- **Outputs:** `Patient`, `Prescription`, `PrescriptionWithPatient`, booleans for deletion, and dashboard summary objects.

**Dependencies:**
- `drizzle-orm` (`desc`, `eq`, `ilike`, `or`)
- `@/db` (`getDb`, `isDatabaseConfigured`)
- `@/db/schema` (`patients`, `prescriptions`, `PatientRow`, `PrescriptionRow`)
- `@/types` (`MedicineItem`, `Patient`, `Prescription`, `PrescriptionWithPatient`)
- `./fallback-store` (all `local*` functions)

**Integration:**
Consumed by Server Components (`app/layout.tsx`, `app/dashboard/page.tsx`, `app/patients/page.tsx`, `app/patients/[id]/page.tsx`, `app/prescriptions/page.tsx`, `app/prescriptions/[id]/page.tsx`, `app/upload/page.tsx`) and Server Actions (`actions/patients.ts`, `actions/prescriptions.ts`).

**Execution Flow:**
1. Caller invokes repository method.
2. `getDb()` returns either the Drizzle client or `null`.
3. If `null`, delegates to `fallback-store.ts`.
4. Otherwise executes Drizzle PostgreSQL query (including `innerJoin` where patient details are needed).
5. Maps database rows into serializable `@/types` objects and applies any multi-field search filters before returning.

---

### fallback-store.ts

**Purpose:**
Provides a zero-configuration, file-backed JSON persistence fallback stored at `.next/clinicocr-local-store.json` whenever PostgreSQL (`DATABASE_URL`) is not configured.

**Why is it needed?**
Enables developers or reviewers to run and test full Patient + Prescription workflows immediately after `npm install` without requiring external cloud credentials first.

**How does it work?**
Reads and writes a `{ patients: Patient[], prescriptions: Prescription[] }` JSON file on disk using Node's `fs/promises`, generating UUIDs with `crypto.randomUUID()` and mimicking PostgreSQL's cascade delete and sort ordering in JavaScript.

**Important Functions:**
- `readStore()` / `writeStore(data)` (internal): Safely reads `.next/clinicocr-local-store.json` (returning empty arrays on missing/corrupt file) and ensures `.next/` exists before writing pretty JSON.
- `localListPatients(query?)`, `localGetPatient(id)`, `localCreatePatient(input)`, `localUpdatePatient(id, input)`, `localDeletePatient(id)`: Patient operations; `localDeletePatient` also removes matching prescriptions (`rx.patient_id !== id`) to mirror `ON DELETE CASCADE`.
- `localListPrescriptions(patientId?)`, `localGetPrescription(id)`, `localCreatePrescription(input)`, `localUpdatePrescription(id, patch)`, `localDeletePrescription(id)`: Prescription operations; `localListPrescriptions` sorts with `important: true` pinned above `false`, then newest `created_at` first.

**Inputs and Outputs:**
- **Inputs:** Query strings, entity IDs, and partial/full entity records.
- **Outputs:** `Patient`, `Prescription`, arrays, `null`, or `boolean`.

**Dependencies:**
- Node built-ins: `fs` (`promises`), `path`, `crypto`
- `@/types` (`Patient`, `Prescription`)

**Integration:**
Called exclusively by `lib/data.ts` whenever `getDb()` returns `null`.

**Execution Flow:**
1. `readStore()` loads `.next/clinicocr-local-store.json` (or initializes empty store on error).
2. In-memory array filtering, sorting, UUID assignment, or cascade deletion runs.
3. For write operations, `writeStore()` persists updated JSON to disk and returns the updated entity.

---

### pdf.ts

**Purpose:**
Generates and triggers a browser download of a formatted A4 PDF report for a verified prescription using **jsPDF** (`exportPrescriptionPdf`).

**Why is it needed?**
Doctors and patients frequently need a printable or shareable summary document containing patient metadata, clinical summary, structured medicines, corrected prescription text, and doctor notes.

**How does it work?**
Runs strictly client-side in the browser. It constructs a `jsPDF` A4 document (`unit: "pt"`), manages vertical cursor `y` and multi-page pagination via `ensureSpace`, wraps long text to printable margins with `doc.splitTextToSize`, formats sections in healthcare blue (`RGB(15, 76, 156)`), and calls `doc.save(...)`.

**Important Functions:**
- `exportPrescriptionPdf(rx: PrescriptionWithPatient)`: Generates the PDF and triggers a download named `prescription-<sanitized-patient-name>-<YYYY-MM-DD>.pdf`.
  - Internal helpers: `ensureSpace(needed)` (adds new A4 page when near bottom margin), `addSectionTitle(title)`, `addWrappedText(text, fontSize)`.

**Inputs and Outputs:**
- **Inputs:** `rx: PrescriptionWithPatient` containing patient details, summary, `medicines_json`, `corrected_text`, `doctor_notes`, `important`, and `created_at`.
- **Outputs:** No return value (`void`); triggers browser PDF file download.

**Dependencies:**
- `jspdf` (`jsPDF`)
- `@/types` (`PrescriptionWithPatient`)
- `@/utils/cn` (`formatDateTime`)

**Integration:**
Called by the **Export PDF** button handler inside `components/prescription/prescription-detail-client.tsx` (passing the current edited state of `correctedText`, `aiSummary`, and `doctorNotes`).

**Execution Flow:**
1. User clicks **Export PDF** on `/prescriptions/[id]`.
2. `exportPrescriptionPdf` initializes A4 `jsPDF` document and draws ClinicOCR header + generation timestamp + divider rule.
3. Appends sections in order: **Patient Details**, **AI Clinical Summary**, **Prescribed Medicines**, **Corrected Prescription Text**, and **Doctor Notes**, wrapping lines and breaking pages automatically.
4. Sanitizes patient name into kebab-case filename and invokes `doc.save(...)`.

---

### storage.ts

**Purpose:**
Optimizes uploaded prescription images using **Sharp** and abstracts storage between inline base64 JPEG data URLs (default, Neon/serverless-friendly) and local disk files under `public/uploads/` (`storePrescriptionImage`).

**Why is it needed?**
Raw smartphone prescription photos can be several megabytes and contain EXIF rotation metadata. Storing huge unoptimized files directly in PostgreSQL bloats rows and slows page loads, while serverless deployments may not have writable persistent disks. This abstraction optimizes images once and makes storage backend configurable.

**How does it work?**
Uses Sharp to auto-orient via EXIF (`.rotate()`), downscale to fit within `1600×1600px` without upscaling small photos (`withoutEnlargement: true`), and compress to JPEG (`quality: 82`, `mozjpeg: true`). Depending on `process.env.CLINICOCR_STORAGE`:
- If `"local"`: writes `rx-<timestamp>-<8-char-uuid>.jpg` to `public/uploads/` and returns `/uploads/<filename>`.
- Otherwise (default): encodes as `data:image/jpeg;base64,...`.

**Important Functions & Types:**
- `StoredImageResult`: `{ imageUrl: string; storageType: "data_url" | "local_file" }`.
- `storePrescriptionImage(inputBuffer: Buffer, _originalFilename: string): Promise<StoredImageResult>`.

**Inputs and Outputs:**
- **Inputs:** Raw image `Buffer` and original filename string (unused in naming, kept in signature).
- **Outputs:** `Promise<StoredImageResult>` with `imageUrl` and `storageType`.

**Dependencies:**
- `sharp`
- Node built-ins: `fs` (`promises`), `path`, `crypto`

**Integration:**
Called in `app/api/analyze/route.ts` in parallel with `preprocessPrescriptionImage(inputBuffer)` so both the stored display image and OCR-optimized image are generated concurrently.

**Execution Flow:**
1. Receives `inputBuffer` from `/api/analyze`.
2. Sharp auto-rotates, resizes (`max 1600×1600`), and compresses to JPEG buffer.
3. Checks `process.env.CLINICOCR_STORAGE === "local"`.
4. Either writes file to `public/uploads/` and returns `/uploads/...`, or encodes base64 JPEG data URL and returns it for database persistence on review save.
