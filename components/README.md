# components – Documentation

## 1. Folder Overview
The `components/` folder organizes all reusable React UI primitives, shared chrome, interactive forms, and client feature views for **ClinicOCR**. It follows a feature-grouped separation where Next.js Server Components under `app/` load data on the server and pass typed props into `"use client"` components here for interactivity.

## 2. Subfolders Organization
- **`layout/`**: Shared sticky top navigation header, responsive mobile nav bar, and missing-environment setup banner (`app-shell.tsx`).
- **`cards/`**: Patient directory management grid (`patients-client.tsx`) and dashboard quick-action controls (`dashboard-actions.tsx`).
- **`forms/`**: React Hook Form + Zod validated Add/Edit Patient modal dialog (`patient-form-dialog.tsx`).
- **`upload/`**: End-to-end prescription upload, image quality inspection, OCR/AI inspection tabs, and doctor-in-the-loop review editor (`upload-client.tsx`).
- **`prescription/`**: Global multi-criteria search view (`prescriptions-search-client.tsx`) and individual record inspection/editing/PDF export view (`prescription-detail-client.tsx`).
- **`ui/`**: Accessible Tailwind + Radix UI design-system primitives (`badge`, `button`, `card`, `dialog`, `input`, `label`, `select`, `skeleton`, `tabs`, `textarea`).

*(Every subfolder above contains its own `README.md` documenting each component file in full detail.)*
