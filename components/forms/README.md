# components/forms – Documentation

## 1. Folder Overview
The `components/forms/` folder houses validated modal and data-entry forms for **ClinicOCR**. Currently it provides the shared patient creation and editing modal dialog reused across the Dashboard, Patients directory, and Upload workflow.

---

## 2. Files Explanation

### patient-form-dialog.tsx

**Purpose:**
Provides a reusable, Zod-validated modal dialog (`PatientFormDialog`) supporting both **Add New Patient** and **Edit Patient** modes using `react-hook-form`.

**Why is it needed?**
Doctors can register a new patient from three places—the Dashboard (`DashboardActions`), the Patients page (`PatientsClient`), or mid-upload (`UploadClient`)—as well as edit existing patients cleanly with consistent validation rules and UX.

**How does it work?**
- **Component Responsibility:** Dual-mode create/edit patient dialog with schema validation, loading state, toast notifications, and parent callback notification.
- **Props (`PatientFormDialogProps`):**
  - `open: boolean` — Controls Radix `<Dialog>` visibility.
  - `onOpenChange: (open: boolean) => void` — Syncs open/close state with parent.
  - `patient?: Patient | null` — Optional patient object; switches dialog into edit mode (`isEditing = Boolean(patient)`).
  - `onSuccess?: (patient: Patient) => void` — Called with the saved `Patient` after Server Action success.
- **Validation (`formSchema`):**
  - `name`: trimmed string, min 2 characters.
  - `age`: coerced integer, `min(1, "Enter patient age")`, `max(130, "Invalid age")`.
  - `gender`: `z.enum(["Male", "Female", "Other"])` with custom error `"Please select a gender"` (rejects empty placeholder value `""`).
  - `phone`: trimmed string, `7–20` characters.
- **State Management & Hooks:**
  - `useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues: ... })`: Default `age` is empty string (showing placeholder `"e.g. 25"`) and default `gender` is empty string (showing disabled `<option value="" disabled>Select Gender</option>`) when adding a new patient.
  - `useEffect`: Resets form values whenever `open` or `patient` changes so switching between Add and Edit never leaks stale inputs.
- **Event Handlers & Server Actions:**
  - `onSubmit(values)`: Calls `updatePatientAction(patient.id, values)` when editing or `createPatientAction(values)` when creating. Displays error toast on `!res.ok`, or success toast, closes dialog, and invokes `onSuccess?.(res.patient)`.
- **Rendering & Child Components:** Uses `<Dialog>`, `<DialogContent>`, `<DialogHeader>`, `<DialogTitle>`, `<DialogDescription>`, `<DialogFooter>`, `<Label>`, `<Input>`, `<NativeSelect>`, and `<Button>`.

**Important Components & Schemas:**
- `formSchema` & `FormValues`
- `PatientFormDialog({ open, onOpenChange, patient, onSuccess }: PatientFormDialogProps)`

**Inputs and Outputs:**
- **Inputs:** Dialog visibility callbacks and optional `Patient` record; user-typed form fields.
- **Outputs:** Calls `createPatientAction` or `updatePatientAction`, shows Sonner toast, closes dialog, and emits created/updated `Patient` to `onSuccess`.

**Dependencies:**
- `react` (`useEffect`)
- `react-hook-form` (`useForm`)
- `@hookform/resolvers/zod` (`zodResolver`)
- `zod` (`z`)
- `sonner` (`toast`)
- `@/components/ui/dialog`, `button`, `input`, `label`, `select`
- `@/actions/patients` (`createPatientAction`, `updatePatientAction`)
- `@/types` (`Patient`)

**Integration:**
Reused by `components/cards/dashboard-actions.tsx`, `components/cards/patients-client.tsx`, and `components/upload/upload-client.tsx`.

**Execution Flow:**
1. Parent toggles `open={true}` (optionally passing `patient` for edit).
2. `useEffect` populates form fields (or blanks age/gender to show `"e.g. 25"` and `"Select Gender"` for new patients).
3. User fills fields and submits form; `zodResolver` validates locally before calling Server Action.
4. On `{ ok: true }`, shows toast, closes modal, and updates parent state via `onSuccess`.
