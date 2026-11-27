---
milestone: ClinicOCR Phase 1 & Phase 2
version: 1.0.0
updated: 2026-11-27T23:35:00+05:30
---

# Roadmap

> **Current Phase:** 4 - Workflow Enhancements & Reporting
> **Status:** complete

## Must-Haves (from SPEC)

- [x] Next.js 15 App Router + TypeScript + shadcn/ui + Tailwind healthcare UI
- [x] Neon PostgreSQL + Drizzle ORM (`patients`, `prescriptions`) with graceful unconfigured-env fallback
- [x] Image preprocessing + Tesseract OCR + Google Gemini Flash structured JSON pipeline
- [x] Doctor review & edit screen before saving any record
- [x] Phase 2: Image quality check, OCR confidence indicator, medicine badges, tags, doctor notes, ⭐ important pinning, multi-field search, PDF export

---

## Phases

### Phase 1: Foundation & Database Setup
**Status:** ✅ Complete
**Objective:** Initialize the Next.js 15 application, healthcare design system, folder structure, environment templates, and Drizzle ORM schema for Neon PostgreSQL.

**Plans:**
- [x] Plan 1.1: Next.js 15 scaffold, dependencies, `.env.example`, and healthcare layout shell (`app/layout.tsx`, navigation, shadcn/ui primitives)
- [x] Plan 1.2: Drizzle ORM schema (`db/schema.ts`), DB connection with graceful fallback (`db/index.ts`), shared types (`types/`), and image storage helper

---

### Phase 2: Patient Management & Clinic Dashboard (PRD Phase 1)
**Status:** ✅ Complete
**Objective:** Deliver patient CRUD (Add, Edit, Delete, Search) and the clinic overview dashboard with live/fallback metrics and quick actions.
**Depends on:** Phase 1

**Plans:**
- [x] Plan 2.1: Server actions & UI for Patient Management (`/patients`, `/patients/[id]`) with React Hook Form + Zod validation
- [x] Plan 2.2: Clinic Dashboard (`/dashboard` & `/`) with Total Patients, Total Prescriptions, Recent Uploads, Quick Upload, and Add Patient widgets

---

### Phase 3: OCR & Gemini AI Prescription Pipeline (PRD Phase 1)
**Status:** ✅ Complete
**Objective:** Implement image preprocessing, Tesseract OCR raw text extraction, Gemini Flash structured medical extraction, and the doctor-in-the-loop review & save flow.
**Depends on:** Phase 2

**Plans:**
- [x] Plan 3.1: `lib/ocr/preprocess.ts` and `lib/ocr/tesseract.ts` with raw OCR output preservation and word-level confidence extraction
- [x] Plan 3.2: `lib/ocr/gemini.ts` structured JSON extraction (`corrected_text`, `summary`, `medicines`, `important_findings`, `tags`) + API/Server Action endpoints
- [x] Plan 3.3: Upload & Doctor Review UI (`/upload`, `/prescriptions/[id]`) allowing full editing before saving to PostgreSQL

---

### Phase 4: Workflow Enhancements & Reporting (PRD Phase 2)
**Status:** ✅ Complete
**Objective:** Add Phase 2 clinical workflow enhancements: pre-OCR image quality checks, OCR confidence badges, smart medicine badges, auto tags, doctor notes, ⭐ important pinning, multi-field search, and PDF export.
**Depends on:** Phase 3

**Plans:**
- [x] Plan 4.1: Smart Image Quality Check (blur, low lighting, cropped, tilted warnings) & OCR Confidence Indicator (`Excellent` / `Good` / `Needs Review` + uncertain word highlighting)
- [x] Plan 4.2: Smart Medicine Badges (`Possibly ...`), Auto Tags, Doctor Notes, and ⭐ Important Records (pinned at top of patient history)
- [x] Plan 4.3: Multi-criteria Search (`/prescriptions`) by Patient Name, Phone, Medicine Name, or Date, plus PDF Report Export

---

## Progress Summary

| Phase | Status | Plans | Complete |
|-------|--------|-------|----------|
| 1 | ✅ | 2/2 | 100% |
| 2 | ✅ | 2/2 | 100% |
| 3 | ✅ | 3/3 | 100% |
| 4 | ✅ | 3/3 | 100% |
