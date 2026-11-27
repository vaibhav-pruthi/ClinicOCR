# utils – Documentation

## 1. Folder Overview
The `utils/` folder holds small, pure, framework-agnostic helper utilities shared across UI components and PDF/formatting logic in **ClinicOCR**. It prevents repeated Tailwind class merging logic and duplicated date formatting configuration across pages and client components.

---

## 2. Files Explanation

### cn.ts

**Purpose:**
Provides Tailwind-safe CSS class concatenation (`cn`) and consistent human-readable date/time formatting helpers (`formatDate` and `formatDateTime`).

**Why is it needed?**
1. shadcn/ui-style components combine default variant classes with custom `className` props; naive string joining causes conflicting Tailwind utilities (e.g., `p-4` vs `p-6`).
2. Prescription records, patient registration timestamps, and exported PDFs all need uniform date formatting and safe handling of malformed date strings.

**How does it work?**
- `cn` passes variadic `ClassValue[]` inputs into `clsx` (resolving conditionals/arrays/objects) and merges conflicting Tailwind utility classes cleanly via `tailwind-merge`.
- `formatDate` and `formatDateTime` convert a `string | Date` input into a `Date`, check `Number.isNaN(date.getTime())` to safely guard invalid inputs, and format using `Intl.DateTimeFormat("en-US", ...)`.

**Important Functions / Helpers:**
- `cn(...inputs: ClassValue[]): string`: Merges conditional CSS classes and resolves Tailwind CSS utility conflicts.
- `formatDate(dateInput: string | Date): string`: Formats dates in `"Mon DD, YYYY"` format (e.g., `"Nov 28, 2026"`); returns `"Unknown date"` if invalid.
- `formatDateTime(dateInput: string | Date): string`: Formats date and time with 2-digit hour and minute (e.g., `"Nov 28, 2026, 02:30 PM"`); returns `"Unknown date"` if invalid.

**Inputs and Outputs:**
- `cn`: Receives any combination of strings, objects, arrays, booleans/undefined (`ClassValue[]`) and returns a deduplicated `string` class list.
- `formatDate` / `formatDateTime`: Receives an ISO date `string` or `Date` instance and returns a localized formatted `string` or `"Unknown date"`.

**Dependencies:**
- `clsx` (`clsx`, `type ClassValue`)
- `tailwind-merge` (`twMerge`)

**Integration:**
- `cn` is imported by every component in `components/ui/` and `components/layout/app-shell.tsx`.
- `formatDate` is used in `app/patients/[id]/page.tsx` and `components/cards/patients-client.tsx`.
- `formatDateTime` is used in `app/dashboard/page.tsx`, `app/patients/[id]/page.tsx`, `components/prescription/prescription-detail-client.tsx`, `components/prescription/prescriptions-search-client.tsx`, and `lib/pdf.ts`.

**Execution Flow:**
1. Caller passes dynamic classes or timestamp strings.
2. For styling: `clsx` flattens conditional arguments → `twMerge` removes overridden Tailwind utilities → final class string applied to JSX elements.
3. For timestamps: string/Date parsed → validity checked via `Number.isNaN(date.getTime())` → formatted via `Intl.DateTimeFormat` for UI display or PDF output.
