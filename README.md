# ClinicOCR — Medical Document Intelligence

AI-powered prescription digitization platform built with **Next.js 15 App Router**, **Tesseract OCR**, **Google Gemini**, **Drizzle ORM**, and **Neon PostgreSQL** for small clinics and private physicians.

---

## 1. Project Overview

**ClinicOCR** converts photographed handwritten prescriptions into structured, searchable digital clinical records in seconds—without replacing full Electronic Medical Record (EMR) systems.

It acts as a fast AI assistant while enforcing two strict clinical-safety principles:
1. **Preserve Raw Truth:** Unmodified raw Tesseract OCR output (`raw_ocr`) is always preserved alongside AI-structured results and stored permanently in the record.
2. **Doctor-in-the-Loop Authority:** Analysis (`POST /api/analyze`) never writes directly to the database. Every prescription requires physician inspection and confirmation (`Verify & Save Prescription`) before persistence.

---

## 2. Project Objectives

- **Minimize Manual Data Entry:** Automate handwriting preprocessing, text extraction, medication parsing, and summary drafting.
- **Prevent Silent AI Hallucination:** Enforce strict JSON output with uncertain-text preservation, `"Possibly "` prefixes for unclear drugs, and word-level OCR confidence highlighting.
- **Organize Patient-Wise History:** Link digitized prescriptions to patient profiles with ⭐ Important record pinning and cascading cleanup.
- **Fast Multi-Criteria Recall & Reporting:** Search all digitized prescriptions across patient name, phone number, prescribed medicine, and date, and export clean A4 PDF clinical reports.
- **Zero-Friction Local Preview Fallback:** Run end-to-end without cloud keys (file-backed `.next/clinicocr-local-store.json` + raw OCR fallback) while upgrading seamlessly to Neon PostgreSQL and Google Gemini when configured.

---

## 3. Main Features

- **Clinic Dashboard (`/dashboard`)**: Live KPI counters (**Total Patients**, **Total Prescriptions**, **Important Records**), quick action triggers (`Add Patient`, `Quick Upload`), and recent upload feed with color-coded medicine badges.
- **Patient Management (`/patients`, `/patients/[id]`)**: Searchable patient directory; Zod-validated Add/Edit modal (`age >= 1` in UI dialog, disabled `"Select Gender"` placeholder, `phone` validation); cascading delete; and per-patient prescription timeline with ⭐ Important items pinned at the top.
- **Pre-OCR Image Quality Check (`POST /api/quality-check`)**: Instant Sharp image diagnostics (`10–100` score + width/height) detecting low resolution/cropping (`<500×400`), low lighting (`meanBrightness < 75`), blur/flat contrast (`stdev < 28` or `entropy < 4.5`), and orientation/tilt (`orientation > 1` or `width > height * 1.8`).
- **Computer-Vision Preprocessing & OCR (`lib/ocr/preprocess.ts`, `lib/ocr/tesseract.ts`)**: EXIF auto-rotation, adaptive upscaling (up to `1800px`), grayscale, normalization, `median(3)` noise reduction, `CLAHE` local contrast enhancement, sharpening, raw text extraction, word-level confidence scoring (`Excellent >= 80`, `Good >= 60`, `Needs Review < 60`), and up to 25 uncertain-word highlights (`confidence < 65`).
- **Gemini AI Structuring & Failover (`lib/ocr/gemini.ts`)**: Extracts `corrected_text`, `summary`, structured `medicines` (`name`, `dosage`, `frequency`), `important_findings`, and clinical `tags` with multi-model automatic cascade (`GEMINI_MODEL || "gemini-3.5-flash"` → `"gemini-3.5-flash"` → `"gemini-3.8-flash"` → `"gemini-3-flash-preview"` → `"gemini-3.1-flash-lite"` → `"gemini-2.5-flash"`).
- **Doctor Review & Verification Studio (`/upload`)**: Tabbed inspection (**Original Image**, **Preprocessed (OCR)**, **Raw OCR Text** with amber `<mark>` highlights), dynamic medicine editor, editable summary/text/findings/tags/doctor notes, and ⭐ Important toggle.
- **Multi-Criteria Search (`/prescriptions`)**: Client-side instant filtering across **Patient Name**, **Phone Number**, **Medicine Name**, and **Date (`YYYY-MM-DD`)**.
- **Prescription Record Detail & PDF Export (`/prescriptions/[id]`)**: Side-by-side Original Image / Raw OCR inspection, optimistic ⭐ Important toggle, inline clinical edits, delete action, and client-side A4 PDF report generation via **jsPDF** (`lib/pdf.ts`).

### Not Implemented / Out of Scope (Current Codebase)
- Authentication, user login, or multi-doctor role separation (`auth: false` in `neon.ts`).
- Full EMR integrations (appointments, billing, clinic inventory, lab orders).
- Voice prescription input, non-English Tesseract language packs (`createWorker("eng")` only), and vector/semantic search.
- Note on folder structure: There are **no** separate `hooks/`, `services/`, or `middleware/` folders. React built-in and library hooks (`useState`, `useEffect`, `useMemo`, `useForm`, `useRouter`, `usePathname`) live inside Client Components under `components/`, while backend services reside in `actions/`, `lib/`, and `app/api/`.

---

## 4. Technology Stack

| Layer | Technology / Library | Purpose |
|-------|----------------------|---------|
| **Framework** | Next.js `15.1.7` (App Router, Turbopack dev) | Full-stack Server Components, Server Actions, API Route Handlers |
| **Language** | TypeScript `5.7.3` | Strict compile-time contracts (`@/*` path alias) |
| **UI & Styling** | React `19`, Tailwind CSS `3.4.17`, `tailwindcss-animate`, Lucide React | Healthcare blue design system & responsive layouts |
| **Primitives** | `@radix-ui/react-dialog`, `react-label`, `react-select`, `react-slot`, `react-tabs`, `cva`, `clsx`, `tailwind-merge` | Accessible UI primitives (`components/ui/`) |
| **Forms & Validation** | `react-hook-form`, `@hookform/resolvers`, `zod` | Client modal validation & server payload schemas |
| **Notifications** | `sonner` | Non-blocking toast alerts (`top-right`) |
| **Image Processing** | `sharp` (`0.33.5`) | Quality inspection, JPEG storage optimization, OCR image enhancement |
| **OCR Engine** | `tesseract.js` (`6.0.0`) + `eng.traineddata` | Offline optical character recognition & per-word confidence |
| **AI Extraction** | `@google/genai` (`1.0.0`) | Strict JSON clinical extraction via Google Gemini Flash models |
| **Database & ORM** | Neon PostgreSQL (`@neondatabase/serverless`), `drizzle-orm`, `drizzle-kit` | Serverless PostgreSQL storage & schema management |
| **PDF Generation** | `jspdf` (`2.5.2`) | Browser-side A4 Prescription Report PDF downloads |

---

## 5. Complete Project Architecture

```mermaid
flowchart TD
    UI["Client Views (components/*)"]
    Pages["Next.js App Router Pages (app/*/page.tsx)"]
    Actions["Server Actions (actions/patients.ts, actions/prescriptions.ts)"]
    ApiQC["POST /api/quality-check"]
    ApiAnalyze["POST /api/analyze"]
    Repo["Data Repository (lib/data.ts)"]
    DB["Neon PostgreSQL + Drizzle (db/index.ts, db/schema.ts)"]
    Fallback["Local JSON Store (lib/fallback-store.ts)"]
    Storage["Image Storage (lib/storage.ts)"]
    Preprocess["Sharp Quality & Preprocess (lib/ocr/preprocess.ts)"]
    OCR["Tesseract.js Worker (lib/ocr/tesseract.ts)"]
    Gemini["Google Gemini Cascade (lib/ocr/gemini.ts)"]
    PDF["jsPDF Generator (lib/pdf.ts)"]

    Pages --> UI
    Pages --> Repo
    UI -->|"CRUD / Review Save"| Actions
    Actions --> Repo
    UI -->|"Selected File"| ApiQC --> Preprocess
    UI -->|"Analyze Request"| ApiAnalyze
    ApiAnalyze --> Storage
    ApiAnalyze --> Preprocess --> OCR --> Gemini
    Repo -->|"If DATABASE_URL set"| DB
    Repo -->|"If unconfigured"| Fallback
    UI -->|"Export PDF"| PDF
```

---

## 6. Folder Structure

Each source-code folder below contains a dedicated `README.md` with file-by-file documentation:

```text
ClinicOCR/
├── README.md                      # Root project documentation
├── actions/                       # Next.js Server Actions + Zod validation
│   ├── patients.ts
│   └── prescriptions.ts
├── app/                           # Next.js 15 App Router routes, layouts, loading skeletons & API
│   ├── globals.css
│   ├── layout.tsx
│   ├── page.tsx
│   ├── api/
│   │   ├── analyze/route.ts
│   │   └── quality-check/route.ts
│   ├── dashboard/
│   │   ├── loading.tsx
│   │   └── page.tsx
│   ├── patients/
│   │   ├── loading.tsx
│   │   ├── page.tsx
│   │   └── [id]/
│   │       ├── loading.tsx
│   │       └── page.tsx
│   ├── prescriptions/
│   │   ├── loading.tsx
│   │   ├── page.tsx
│   │   └── [id]/
│   │       ├── loading.tsx
│   │       └── page.tsx
│   └── upload/
│       ├── loading.tsx
│       └── page.tsx
├── components/                    # Reusable React UI & feature components
│   ├── cards/
│   │   ├── dashboard-actions.tsx
│   │   └── patients-client.tsx
│   ├── forms/
│   │   └── patient-form-dialog.tsx
│   ├── layout/
│   │   └── app-shell.tsx
│   ├── prescription/
│   │   ├── prescription-detail-client.tsx
│   │   └── prescriptions-search-client.tsx
│   ├── ui/                        # shadcn/ui-style Tailwind + Radix primitives
│   └── upload/
│       └── upload-client.tsx
├── db/                            # Drizzle schema & Neon HTTP connection helper
│   ├── index.ts
│   └── schema.ts
├── lib/                           # Core data repository, fallback store, PDF, storage & OCR/AI
│   ├── data.ts
│   ├── fallback-store.ts
│   ├── pdf.ts
│   ├── storage.ts
│   └── ocr/
│       ├── gemini.ts
│       ├── preprocess.ts
│       └── tesseract.ts
├── scripts/                       # Cross-platform (.ps1 / .sh) GSD validators & repo search helpers
├── types/                         # Shared domain & OCR/AI TypeScript contracts
│   └── index.ts
├── utils/                         # Tailwind class merge (cn) & Intl date formatters
│   └── cn.ts
├── .env.example                   # Environment template (no secrets)
├── drizzle.config.ts              # Drizzle Kit configuration reading .env.local
├── neon.ts                        # Neon branch policy configuration (@neon/config)
├── next.config.ts                 # Next.js config (serverExternalPackages & tracing root)
├── postcss.config.mjs             # PostCSS Tailwind + Autoprefixer pipeline
├── tailwind.config.ts             # Theme token mapping & content globs
└── tsconfig.json                  # TypeScript strict settings & @/* path mapping
```

*(Workspace methodology files live in `.agent/`, `.agents/`, `.gemini/`, `.gsd/`, `adapters/`, `PROJECT_RULES.md`, `GSD-STYLE.md`, `model_capabilities.yaml`, and `VERSION`; `eng.traineddata` provides Tesseract's local English language trained model.)*

---

## 7. Important Modules & Root Configuration Files

### Application Layers
- **Routing & Streaming (`app/`):** Every page sets `dynamic = "force-dynamic"` and pairs with a matching `loading.tsx` skeleton for responsive App Router transitions.
- **Server Mutations (`actions/`):** Typed Server Actions validate inputs with Zod, persist changes via `lib/data.ts`, and trigger `revalidatePath` on affected views.
- **Repository & Fallback (`db/`, `lib/data.ts`, `lib/fallback-store.ts`):** Uses Neon PostgreSQL via Drizzle ORM when `DATABASE_URL` is valid; automatically uses `.next/clinicocr-local-store.json` otherwise.
- **OCR, Quality & Storage (`lib/storage.ts`, `lib/ocr/`):** Handles Sharp quality evaluation, JPEG storage optimization, OCR image preprocessing, Tesseract word confidence analysis, and Gemini failover.

### Root Configuration Files
- **`next.config.ts`**: Marks `sharp` and `tesseract.js` in `serverExternalPackages` so Next.js does not bundle native/worker binaries into webpack/Turbopack server chunks; sets `outputFileTracingRoot: path.join(__dirname)` to anchor tracing inside `ClinicOCR/` when parent directories have lockfiles; and sets `images.unoptimized: true`.
- **`tsconfig.json`**: Enables `strict: true`, `noEmit: true`, `moduleResolution: "bundler"`, `jsx: "preserve"`, and maps `@/*` to `./*`.
- **`tailwind.config.ts`**: Configures class-based dark mode token readiness (`darkMode: ["class"]`), scans `app/`, `components/`, and `lib/`, binds semantic colors (`primary`, `secondary`, `card`, `accent`, `muted`, `destructive`, `border`, `input`, `ring`) to HSL CSS variables in `app/globals.css`, and enables `tailwindcss-animate`.
- **`postcss.config.mjs`**: Registers `tailwindcss` and `autoprefixer` plugins.
- **`drizzle.config.ts`**: Configures `drizzle-kit` for PostgreSQL (`schema: "./db/schema.ts"`, `out: "./drizzle"`). Because `drizzle-kit` does not auto-load `.env.local`, it checks `process.env.DATABASE_URL` first and falls back to parsing `DATABASE_URL=` directly from `.env.local` using `fs.readFileSync`.
- **`neon.ts`**: Declares Neon CLI branch policy via `defineConfig` from `@neon/config/v1` (`auth: false`; applies a `7d` TTL to newly created non-default branches while keeping default/existing branch settings unchanged).

---

## 8. Application Workflow

```mermaid
flowchart LR
    Start["GET / -> Redirect /dashboard"] --> Dash["Clinic Dashboard (/dashboard)"]
    Dash --> AddP["Add Patient Modal"]
    Dash --> Patients["Patient Directory (/patients)"]
    Patients --> History["Patient History (/patients/id)"]
    Dash --> Upload["Upload Prescription (/upload)"]
    History -->|"Upload Rx (?patientId=...)"| Upload
    Upload -->|"Doctor Clicks Verify & Save"| SaveAction["savePrescriptionAction"]
    SaveAction --> Detail["Prescription Detail (/prescriptions/id)"]
    Detail -->|"Toggle Important / Edit / Delete"| UpdateAction["updatePrescriptionAction / deletePrescriptionAction"]
    Detail -->|"Export PDF"| PDF["Download A4 PDF"]
    Dash --> Search["Global Search (/prescriptions)"]
    Search --> Detail
```

---

## 9. Database Architecture

Defined in `db/schema.ts` and managed by Drizzle ORM (`drizzle-orm/neon-http` + `@neondatabase/serverless`):

```mermaid
erDiagram
    patients ||--o{ prescriptions : "has many (cascade delete)"
    patients {
        uuid id PK
        text name
        integer age
        text gender
        text phone
        timestamp created_at
    }
    prescriptions {
        uuid id PK
        uuid patient_id FK
        text image_url
        text raw_ocr
        text corrected_text
        text ai_summary
        json medicines_json
        json important_findings
        text doctor_notes
        json tags
        boolean important
        integer ocr_confidence
        timestamp created_at
    }
```

- **Primary Keys:** Auto-generated PostgreSQL UUIDs (`uuid().defaultRandom().primaryKey()`).
- **Foreign Key & Cascade:** `prescriptions.patient_id` references `patients.id` with `{ onDelete: "cascade" }`.
- **JSON Columns:** `medicines_json` (`MedicineItem[]`), `important_findings` (`string[]`), and `tags` (`string[]`) avoid over-fragmented join tables for lightweight clinical search while preserving strong TypeScript `$type<...>()` hints.
- **Fallback Parity:** When `DATABASE_URL` is absent, `lib/fallback-store.ts` mirrors this structure, sorting (`important DESC, created_at DESC`), and cascade deletion inside `.next/clinicocr-local-store.json`.

---

## 10. AI / OCR Workflow

```mermaid
sequenceDiagram
    participant Doc as Doctor Browser (/upload)
    participant QC as POST /api/quality-check
    participant Analyze as POST /api/analyze
    participant Sharp as Sharp (storage & preprocess)
    participant Tess as Tesseract.js (eng)
    participant Gem as Google Gemini Cascade
    participant Action as savePrescriptionAction

    Doc->>QC: Upload JPG/PNG on file select
    QC->>Sharp: analyzeImageQuality(buffer)
    Sharp-->>Doc: score (10-100), dimensions, warnings

    Doc->>Analyze: Click "Analyze Prescription"
    par Parallel Step 1
        Analyze->>Sharp: storePrescriptionImage (1600px JPEG or local file)
    and
        Analyze->>Sharp: preprocessPrescriptionImage (rotate, resize, grayscale, normalize, median, CLAHE, sharpen PNG)
    end
    Analyze->>Tess: runTesseractOcr(processedBuffer)
    Tess-->>Analyze: raw_ocr, confidence_score, confidence_level, uncertain_words
    Analyze->>Gem: refineOcrWithGemini(raw_ocr)
    Note over Gem: Cascading retry across candidate models -> JSON Zod validation or safe raw fallback
    Gem-->>Analyze: corrected_text, summary, medicines, important_findings, tags
    Analyze-->>Doc: Return payload (NOT saved yet)

    Note over Doc: Doctor edits fields & reviews highlighted uncertain words
    Doc->>Action: Click "Verify & Save Prescription"
    Action-->>Doc: Persisted record -> redirect to /prescriptions/[id]
```

---

## 11. Environment Variables

Configure variables inside `.env.local` (never commit `.env.local`; `.gitignore` ignores `.env*` except `.env.example`):

| Variable | Required? | Default / Behavior if Missing | Description |
|----------|-----------|-------------------------------|-------------|
| `DATABASE_URL` | Optional (Recommended) | Falls back to `.next/clinicocr-local-store.json` + UI banner | Neon PostgreSQL connection URI (`postgresql://...`). |
| `GEMINI_API_KEY` | Optional (Recommended) | Skips AI call; places raw OCR into `corrected_text` with `"Needs Review"` tag + UI banner | Google Gemini API key for `@google/genai`. |
| `GEMINI_MODEL` | Optional | Code defaults to `gemini-3.5-flash` (first in failover cascade) | Preferred Gemini model name (e.g., `gemini-3.5-flash`, `gemini-2.5-flash`). Note: `.env.example` lists `gemini-2.5-flash` as an override example. |
| `CLINICOCR_STORAGE` | Optional | Stores optimized base64 JPEG `data:image/jpeg;base64,...` strings | Set to `local` to write uploaded scans as files in `public/uploads/`. |

---

## 12. Installation Instructions

**Prerequisites:** Node.js `v20+` (verified on `v22.22.2`) and `npm`.

1. Clone or open the `ClinicOCR` project directory.
2. Install dependencies cleanly:
   ```bash
   npm install
   ```
   *(If syncing inside OneDrive or locked Windows directories causes partial installs, run `npm ci --no-audit --no-fund`.)*

---

## 13. Development Setup

1. Copy `.env.example` to `.env.local`:
   - Windows PowerShell: `Copy-Item .env.example .env.local`
   - macOS / Linux: `cp .env.example .env.local`
2. Add your `DATABASE_URL` (Neon PostgreSQL) and `GEMINI_API_KEY` inside `.env.local` (or leave them blank to run in local preview fallback mode).
3. Push the Drizzle schema to Neon PostgreSQL (when `DATABASE_URL` is configured):
   ```bash
   npm run db:push
   ```
4. Useful verification & DB commands defined in `package.json`:
   - Typecheck: `npm run typecheck` (`tsc --noEmit`)
   - Lint: `npm run lint` (`next lint`)
   - Generate SQL migrations: `npm run db:generate` (`drizzle-kit generate`)
   - Open Drizzle Studio: `npm run db:studio` (`drizzle-kit studio`)

---

## 14. Running the Application

Start the local development server (uses **Turbopack** by default for fast route compilation):

```bash
npm run dev
```

*(To fall back to Webpack dev server instead of Turbopack, run `npm run dev:webpack`.)*

Open `http://localhost:3000` in your browser—it redirects automatically to `http://localhost:3000/dashboard`.

---

## 15. Build and Deployment Instructions

1. Verify TypeScript types and create a production Next.js build:
   ```bash
   npm run typecheck
   npm run build
   ```
2. Start the production server locally:
   ```bash
   npm run start
   ```
3. **Deployment Notes:**
   - Ensure `DATABASE_URL`, `GEMINI_API_KEY`, and optionally `GEMINI_MODEL` are configured in your hosting provider's environment settings.
   - Keep `CLINICOCR_STORAGE` unset (default `data_url` mode) when deploying to ephemeral/serverless hosts such as Vercel so prescription images persist safely inside PostgreSQL without needing persistent local disk storage.
   - Ensure `eng.traineddata` remains available in the deployed working directory alongside `next.config.ts`'s `serverExternalPackages: ["sharp", "tesseract.js"]` configuration so Tesseract OCR loads cleanly.
