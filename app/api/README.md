# app/api – Documentation

## 1. Folder Overview
The `app/api/` folder organizes all Next.js App Router HTTP API Route Handlers for **ClinicOCR**. While relational CRUD mutations use Server Actions (`actions/`), binary image uploads (`multipart/form-data`) for pre-OCR image diagnostics and full OCR + Gemini AI processing run through dedicated REST `POST` endpoints here.

## 2. Subfolders & Endpoints Overview
- **`analyze/`** (`POST /api/analyze`): Accepts an uploaded prescription image, optimizes/stores it, runs Sharp preprocessing + Tesseract OCR + Google Gemini structured extraction, and returns full review data to the client without auto-saving to the database.
- **`quality-check/`** (`POST /api/quality-check`): Runs fast pre-OCR image quality checks (resolution/cropping, lighting brightness, blur/contrast, and tilt/orientation) immediately after a file is selected in the upload UI.

*(Detailed endpoint documentation lives inside each subfolder's own `README.md`.)*
