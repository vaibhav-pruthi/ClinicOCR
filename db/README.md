# db – Documentation

## 1. Folder Overview
The `db/` folder implements the PostgreSQL database layer for **ClinicOCR** using **Drizzle ORM** and the **Neon Serverless PostgreSQL** driver (`@neondatabase/serverless`). It defines the relational schema, manages connection caching, and provides safe configuration detection so the app degrades gracefully when `DATABASE_URL` is absent.

---

## 2. Files Explanation

### schema.ts

**Purpose:**
Defines the PostgreSQL relational tables (`patients` and `prescriptions`), column constraints, foreign-key cascade behavior, and inferred TypeScript row/insert types (`PatientRow`, `NewPatientRow`, `PrescriptionRow`, `NewPrescriptionRow`).

**Why is it needed?**
ClinicOCR stores patient demographics separately from multiple digitized prescription records per patient. Having a typed Drizzle schema gives compile-time query safety, drives `drizzle-kit push` / `drizzle-kit generate` migrations via `drizzle.config.ts`, and preserves structured arrays (`medicines_json`, `important_findings`, `tags`) natively in PostgreSQL JSON columns.

**How does it work?**
Uses `pgTable` from `drizzle-orm/pg-core` to declare two relational tables linked by a one-to-many foreign key (`patients.id` → `prescriptions.patient_id`).

**Database Schema, Tables, Columns & Relationships:**
1. **`patients` table**:
   - `id`: `uuid("id").defaultRandom().primaryKey()` — Auto-generated UUID primary key.
   - `name`: `text("name").notNull()` — Patient full name.
   - `age`: `integer("age").notNull()` — Patient age.
   - `gender`: `text("gender").notNull()` — Patient gender.
   - `phone`: `text("phone").notNull()` — Contact phone number.
   - `created_at`: `timestamp("created_at").defaultNow().notNull()` — Record creation timestamp.
2. **`prescriptions` table**:
   - `id`: `uuid("id").defaultRandom().primaryKey()` — Auto-generated UUID primary key.
   - `patient_id`: `uuid("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" })` — Foreign key referencing `patients.id`; deleting a patient automatically cascades to delete all associated prescriptions.
   - `image_url`: `text("image_url").notNull()` — Data URL or local file path to the optimized prescription image.
   - `raw_ocr`: `text("raw_ocr").notNull()` — Unmodified Tesseract OCR output preserved for verification.
   - `corrected_text`: `text("corrected_text").notNull()` — Doctor/AI-refined prescription text.
   - `ai_summary`: `text("ai_summary").notNull()` — Concise clinical summary.
   - `medicines_json`: `json("medicines_json").$type<MedicineItem[]>().default([]).notNull()` — Array of structured `{ name, dosage, frequency }` objects.
   - `important_findings`: `json("important_findings").$type<string[]>().default([]).notNull()` — Highlighted clinical observations.
   - `doctor_notes`: `text("doctor_notes").default("").notNull()` — Editable physician follow-up notes.
   - `tags`: `json("tags").$type<string[]>().default([]).notNull()` — Categorization badges (e.g., `"Fever"`, `"Pediatric"`).
   - `important`: `boolean("important").default(false).notNull()` — Pin-to-top flag in patient history and search results.
   - `ocr_confidence`: `integer("ocr_confidence")` — Nullable `0–100` integer OCR confidence score.
   - `created_at`: `timestamp("created_at").defaultNow().notNull()` — Record creation timestamp.

**Important Exports:**
- Table definitions: `patients`, `prescriptions`
- Inferred Drizzle types: `PatientRow`, `NewPatientRow`, `PrescriptionRow`, `NewPrescriptionRow`

**Inputs and Outputs:**
- **Inputs:** `MedicineItem` type from `@/types`.
- **Outputs:** Drizzle PostgreSQL table objects and TypeScript select/insert types.

**Dependencies:**
- `drizzle-orm/pg-core` (`pgTable`, `uuid`, `text`, `integer`, `json`, `boolean`, `timestamp`)
- `@/types` (`MedicineItem`)

**Integration:**
- Consumed by `db/index.ts` (passed as `{ schema }` to `drizzle()`).
- Referenced by `drizzle.config.ts` (`schema: "./db/schema.ts"`) for CLI schema push/generation.
- Queried directly by `lib/data.ts`.

**Execution Flow:**
1. Imported at startup by `db/index.ts` and `lib/data.ts`.
2. During `npm run db:push`, `drizzle-kit` reads this schema and synchronizes columns and foreign keys in Neon PostgreSQL.

---

### index.ts

**Purpose:**
Validates database configuration from `process.env.DATABASE_URL` and provides a lazily initialized, cached Drizzle + Neon HTTP database client via `getDb()`.

**Why is it needed?**
ClinicOCR supports zero-config local preview mode when `DATABASE_URL` has not been set yet, as well as Neon Serverless HTTP connections in production/development without re-instantiating the HTTP client on every query.

**How does it work?**
- `isDatabaseConfigured()` checks whether `process.env.DATABASE_URL` exists and starts with `postgres://` or `postgresql://`.
- `getDb()` returns `null` if unconfigured; otherwise it lazily initializes a module-scoped `cachedDb` singleton wrapping `neon(url)` with `drizzle(sql, { schema })`.

**Important Functions:**
- `isDatabaseConfigured(): boolean` — Checks if `DATABASE_URL` has a valid PostgreSQL URI scheme (`postgres://` or `postgresql://`).
- `getDb()` — Returns the cached `drizzle` client bound to `./schema`, or `null` if `DATABASE_URL` is missing/invalid.

**Inputs and Outputs:**
- **Inputs:** `process.env.DATABASE_URL` environment variable.
- **Outputs:** `boolean` (from `isDatabaseConfigured`) or Drizzle database instance / `null` (from `getDb`).

**Dependencies:**
- `@neondatabase/serverless` (`neon`)
- `drizzle-orm/neon-http` (`drizzle`)
- `./schema` (`* as schema`)

**Integration:**
- Imported by `lib/data.ts`: every CRUD function checks `const db = getDb(); if (!db) return local...;` and `getSystemStatus()` uses `isDatabaseConfigured()` so `app/layout.tsx` can display a setup banner when unconfigured.

**Execution Flow:**
1. Caller invokes `getDb()`.
2. `isDatabaseConfigured()` inspects `process.env.DATABASE_URL?.trim()`.
3. If invalid or empty, returns `null` immediately (triggering JSON fallback store in `lib/data.ts`).
4. If configured and `cachedDb` is unset, creates `neon(...)` client + Drizzle instance, caches it in `cachedDb`, and returns it.
5. Subsequent server calls reuse `cachedDb`.
