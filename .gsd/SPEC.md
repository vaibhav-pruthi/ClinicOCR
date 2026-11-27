# SPEC.md — ClinicOCR Project Specification

> **Status**: `FINALIZED`
>
> ⚠️ **Planning Lock**: Specification finalized from user PRD and architectural decisions. Ready for roadmap execution.

## Vision
ClinicOCR is a lightweight, AI-powered medical document intelligence platform that converts handwritten prescriptions into structured, searchable digital records using Tesseract OCR and Google Gemini Flash. It is not intended to replace Electronic Medical Record (EMR) systems; instead, it acts as a fast AI assistant for small clinics and private doctors while keeping the doctor in complete control of every saved record.

## Goals
1. **Minimize Manual Entry** — Convert handwritten prescription images into structured digital records in under 15 seconds for AI processing and under 30 seconds end-to-end.
2. **Preserve Raw Truth & Doctor Authority** — Always display unmodified Tesseract raw OCR alongside Gemini-refined output; never auto-save without doctor review and editing.
3. **Patient-Wise Searchable History** — Organize prescriptions under patient profiles with fast lookup by patient name, phone number, medicine name, or prescription date.
4. **Premium Lightweight Healthcare UX** — Clean, spacious, desktop-first responsive UI with healthcare blue accents, soft shadows, rounded cards, skeleton loaders, and graceful error handling.

## Non-Goals (Out of Scope)
- Authentication & multi-doctor accounts
- Full EMR integration, appointment management, billing, or inventory management
- Lab integrations, voice prescriptions, multi-language OCR, or native mobile apps
- AI semantic/vector search (keyword & structured filtering only)

## Constraints
- **Stack**: Next.js 15 (App Router), TypeScript, Tailwind CSS, shadcn/ui, React Hook Form, Zod, Lucide React, Sonner, Drizzle ORM, Neon PostgreSQL, Tesseract OCR, Google Gemini Flash.
- **Environment**: Graceful fallback and clear empty/configuration states when `DATABASE_URL` or `GEMINI_API_KEY` are not yet configured in `.env.local`.
- **Image Storage**: Store uploaded prescription images (`image_url`) via an abstraction supporting optimized data URLs / local uploads.
- **AI Safety**: Gemini must return valid JSON only, never hallucinate missing information, preserve uncertain text, and prefix unclear medicine names with `"Possibly"`.

## Success Criteria
- [ ] Prescription image preprocessed, OCR-extracted, and Gemini-structured in ~15 seconds
- [ ] Raw OCR output preserved and visible before and after saving
- [ ] Doctor can edit corrected text, medicines, summary, findings, tags, and notes before saving
- [ ] Patient CRUD and patient-wise prescription history with ⭐ Important pinning
- [ ] Phase 2 quality checks, confidence indicators, medicine badges, multi-field search, and PDF report export working end-to-end
- [ ] Production build (`npm run build`) and typecheck pass with zero errors

## Technical Requirements

| Requirement | Priority | Notes |
|-------------|----------|-------|
| Next.js 15 App Router + TypeScript + Tailwind + shadcn/ui | Must-have | Healthcare blue theme, responsive desktop/tablet |
| Neon PostgreSQL + Drizzle ORM (`patients`, `prescriptions`) | Must-have | UUID PKs, JSON columns for `medicines_json` & `tags` |
| Image Preprocessing (`lib/ocr/preprocess.ts`) | Must-have | Auto resize, rotate, contrast, denoise, adaptive threshold, grayscale, sharpen |
| Tesseract OCR (`lib/ocr/tesseract.ts`) | Must-have | Raw text + word confidence metrics |
| Google Gemini Flash (`lib/ocr/gemini.ts`) | Must-have | Strict JSON schema, zero hallucination |
| Phase 1 Core Flows (Dashboard, Patients, Upload, Review, History) | Must-have | Doctor-in-the-loop before DB insert |
| Phase 2 Enhancements (Quality check, Confidence, Badges, Search, Notes, Important, PDF) | Must-have | Built cleanly on top of Phase 1 |

---

*Last updated: 2026-11-27*
