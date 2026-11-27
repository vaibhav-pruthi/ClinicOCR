# components/ui – Documentation

## 1. Folder Overview
The `components/ui/` folder contains **ClinicOCR's** reusable shadcn/ui-style design-system primitives built on Tailwind CSS tokens (`app/globals.css`), `class-variance-authority` (`cva`), `@radix-ui` accessibility primitives, and `@/utils/cn`.

---

## 2. Files Explanation

### badge.tsx

**Purpose:**
Renders pill status badges (`Badge`) with semantic healthcare variants (`default`, `secondary`, `outline`, `medical`, `warning`, `success`, `destructive`).

**Why is it needed?**
Used throughout ClinicOCR to visually distinguish confirmed medicines (`medical` blue), uncertain `"Possibly ..."` medicines or low OCR warnings (`warning` amber), high OCR scores (`success` emerald), patient metadata (`secondary`), and tags (`outline`).

**How does it work?**
Defines `badgeVariants` via `cva` and renders a styled `<div>` merging variant styles with optional `className` using `cn`.

**Important Exports:** `Badge`, `badgeVariants`, `type BadgeProps`.
**Inputs & Outputs:** Accepts `BadgeProps` (`variant`, `className`, `HTMLAttributes<HTMLDivElement>`) and renders a styled pill `<div>`.
**Dependencies:** `react`, `class-variance-authority`, `@/utils/cn`.
**Integration:** Imported by pages and components across `app/` and `components/`.
**Execution Flow:** Resolves `variant` classes via `badgeVariants({ variant })` → merges with `className` → renders pill element.

---

### button.tsx

**Purpose:**
Implements an accessible, forward-ref `Button` component supporting `variant` (`default`, `destructive`, `outline`, `secondary`, `ghost`, `link`), `size` (`default`, `sm`, `lg`, `icon`), and Radix polymorphic `asChild` rendering (`Slot`).

**Why is it needed?**
Standardizes button styling, focus rings, disabled opacity, and Next.js `<Link>` wrapping (`<Button asChild><Link ... /></Button>`) without nesting `<button>` inside `<a>`.

**How does it work?**
Uses `cva` for `buttonVariants` and switches rendered element `Comp` between `@radix-ui/react-slot`'s `Slot` (when `asChild` is `true`) and native `"button"`.

**Important Exports:** `Button`, `buttonVariants`, `type ButtonProps`.
**Inputs & Outputs:** `ButtonProps` (`variant`, `size`, `asChild`, standard button attributes) → renders `<Slot>` or `<button>`.
**Dependencies:** `react`, `@radix-ui/react-slot`, `class-variance-authority`, `@/utils/cn`.
**Integration:** Used across all action bars, forms, cards, and navigation triggers.
**Execution Flow:** Inspects `asChild` → computes Tailwind classes from `buttonVariants({ variant, size })` → forwards `ref` and props.

---

### card.tsx

**Purpose:**
Provides structured rounded container primitives (`Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`).

**Why is it needed?**
Establishes ClinicOCR's elevated white-card visual hierarchy (`rounded-xl border bg-card shadow-sm`) for KPI metrics, forms, OCR previews, and search panels.

**How does it work?**
Each subcomponent uses `React.forwardRef` to apply standardized spacing/typography classes merged via `cn`.

**Important Exports:** `Card`, `CardHeader`, `CardFooter`, `CardTitle`, `CardDescription`, `CardContent`.
**Inputs & Outputs:** Standard `HTMLAttributes` with custom `className` → forwards ref to semantic `<div>`/`<h3>`/`<p>`.
**Dependencies:** `react`, `@/utils/cn`.
**Integration:** Used in every route, loading skeleton, and feature view.
**Execution Flow:** Applies base card spacing classes and merges caller overrides via `cn`.

---

### dialog.tsx

**Purpose:**
Wraps `@radix-ui/react-dialog` (`"use client"`) into styled accessible modal primitives (`Dialog`, `DialogPortal`, `DialogOverlay`, `DialogClose`, `DialogTrigger`, `DialogContent`, `DialogHeader`, `DialogFooter`, `DialogTitle`, `DialogDescription`).

**Why is it needed?**
Provides focus-trapped, ESC-closable, backdrop-blurred modals with screen-reader accessible close buttons (`<X />` + `sr-only`) for Patient creation/editing.

**How does it work?**
Re-exports Radix `Root`, `Trigger`, `Portal`, `Close`, and adds `forwardRef` wrappers around `Overlay`, `Content`, `Title`, and `Description` plus flex layout wrappers `DialogHeader` and `DialogFooter`. `DialogContent` portals an overlay and centered modal card with built-in close trigger.

**Important Exports:** `Dialog`, `DialogPortal`, `DialogOverlay`, `DialogClose`, `DialogTrigger`, `DialogContent`, `DialogHeader`, `DialogFooter`, `DialogTitle`, `DialogDescription`.
**Inputs & Outputs:** Controlled Radix dialog props (`open`, `onOpenChange`, `children`) → accessible portaled modal DOM.
**Dependencies:** `react`, `@radix-ui/react-dialog`, `lucide-react` (`X`), `@/utils/cn`.
**Integration:** Used by `components/forms/patient-form-dialog.tsx`.
**Execution Flow:** When `open` is `true`, Radix mounts portal overlay + centered content, manages focus trap, and fires `onOpenChange(false)` on backdrop click, ESC, or Close icon click.

---

### input.tsx

**Purpose:**
Provides a styled single-line form input component (`Input`) with `React.forwardRef` support for `react-hook-form`.

**Why is it needed?**
Maintains consistent height (`h-10`), border radius, focus rings, placeholder color, and disabled styling across search bars, patient fields, date pickers, and medicine editors.

**How does it work?**
Forwards `ref`, `type`, `className`, and input props directly to a styled HTML `<input>`.

**Important Exports:** `Input`, `type InputProps`.
**Inputs & Outputs:** `React.InputHTMLAttributes<HTMLInputElement>` → styled `<input>`.
**Dependencies:** `react`, `@/utils/cn`.
**Integration:** Used in `PatientFormDialog`, `PatientsClient`, `PrescriptionsSearchClient`, `PrescriptionDetailClient`, and `UploadClient`.
**Execution Flow:** Merges base input Tailwind classes with `className` and attaches React ref.

---

### label.tsx

**Purpose:**
Wraps `@radix-ui/react-label` into a styled accessible `<Label>` component.

**Why is it needed?**
Associates clickable accessible form labels with inputs/selects/textareas via `htmlFor` while automatically styling disabled peer states (`peer-disabled:opacity-70`).

**How does it work?**
Uses `React.forwardRef` wrapping `LabelPrimitive.Root` with `text-sm font-medium leading-none`.

**Important Exports:** `Label`.
**Inputs & Outputs:** Radix `LabelPrimitive.Root` props (`htmlFor`, `className`, `children`) → accessible `<label>`.
**Dependencies:** `react`, `@radix-ui/react-label`, `@/utils/cn`.
**Integration:** Used across all form controls in `PatientFormDialog`, `PrescriptionDetailClient`, and `UploadClient`.
**Execution Flow:** Forwards ref and merges classes into `LabelPrimitive.Root`.

---

### select.tsx

**Purpose:**
Provides a styled native `<select>` dropdown component (`NativeSelect`, `"use client"`) matching `Input` dimensions and focus rings while integrating cleanly with `react-hook-form`'s `register()`.

**Why is it needed?**
Native `<select>` ensures keyboard accessibility, mobile OS picker ergonomics, and effortless controlled/uncontrolled usage with `register()` for patient and gender dropdowns.

**How does it work?**
Forwards `ref`, `className`, `children` (`<option>` elements), and HTML select props to `<select>`.

**Important Exports:** `NativeSelect`, `type SelectProps`.
**Inputs & Outputs:** `React.SelectHTMLAttributes<HTMLSelectElement>` → styled `<select>`.
**Dependencies:** `react`, `@/utils/cn`.
**Integration:** Used for Gender selection in `PatientFormDialog` (with disabled `"Select Gender"` placeholder) and Patient selection in `UploadClient`.
**Execution Flow:** Merges base select styles via `cn` and forwards `ref` and change handlers to `<select>`.

---

### skeleton.tsx

**Purpose:**
Provides an animated pulsing placeholder block (`Skeleton`) for Next.js loading boundaries.

**Why is it needed?**
Allows every route (`loading.tsx`) to mirror page geometry immediately while server queries execute.

**How does it work?**
Renders a `<div>` with `animate-pulse rounded-lg bg-muted` merged with sizing utility `className` props.

**Important Exports:** `Skeleton`.
**Inputs & Outputs:** `React.HTMLAttributes<HTMLDivElement>` → animated placeholder `<div>`.
**Dependencies:** `@/utils/cn`.
**Integration:** Used across all 6 `loading.tsx` route files (`app/dashboard/loading.tsx`, `app/patients/loading.tsx`, `app/patients/[id]/loading.tsx`, `app/prescriptions/loading.tsx`, `app/prescriptions/[id]/loading.tsx`, `app/upload/loading.tsx`).
**Execution Flow:** Renders pulsing CSS skeleton container sized by caller `className`.

---

### tabs.tsx

**Purpose:**
Wraps `@radix-ui/react-tabs` (`"use client"`) into styled tab primitives (`Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`).

**Why is it needed?**
Allows clinicians to switch cleanly within a compact pane between Original Image, Preprocessed (OCR) image, and Raw OCR Output without cluttering the screen.

**How does it work?**
Exports `Tabs = TabsPrimitive.Root` plus `forwardRef`-styled `TabsList` (muted pill track), `TabsTrigger` (active card pill shadow via `data-[state=active]`), and `TabsContent`.

**Important Exports:** `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`.
**Inputs & Outputs:** Radix Tabs props (`defaultValue`, `value`, `children`) → accessible keyboard-navigable tab panels.
**Dependencies:** `react`, `@radix-ui/react-tabs`, `@/utils/cn`.
**Integration:** Used in `components/upload/upload-client.tsx` (3-tab OCR workspace) and `components/prescription/prescription-detail-client.tsx` (2-tab record inspection).
**Execution Flow:** Tracks active tab value via Radix `TabsPrimitive.Root`, switches visible `TabsContent` panel, and highlights active trigger.

---

### textarea.tsx

**Purpose:**
Provides a multi-line styled `<Textarea>` primitive (`min-h-[100px]`) supporting `React.forwardRef`.

**Why is it needed?**
Standardizes multi-line clinical editors for Corrected Prescription Text, AI Clinical Summary, Important Findings, and Doctor Notes.

**How does it work?**
Forwards `ref`, `className`, and props directly to HTML `<textarea>` with consistent border and focus ring tokens.

**Important Exports:** `Textarea`, `type TextareaProps`.
**Inputs & Outputs:** `React.TextareaHTMLAttributes<HTMLTextAreaElement>` → styled `<textarea>`.
**Dependencies:** `react`, `@/utils/cn`.
**Integration:** Used in `components/upload/upload-client.tsx` and `components/prescription/prescription-detail-client.tsx`.
**Execution Flow:** Merges base styles via `cn` and forwards `ref` and controlled value/onChange props.
