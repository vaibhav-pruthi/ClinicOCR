"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  createPrescription,
  deletePrescription,
  updatePrescription,
} from "@/lib/data";

const medicineSchema = z.object({
  name: z.string().trim().min(1, "Medicine name is required"),
  dosage: z.string().trim().default(""),
  frequency: z.string().trim().default(""),
});

const savePrescriptionSchema = z.object({
  patient_id: z.string().uuid("Please select a valid patient"),
  image_url: z.string().min(1, "Prescription image is required"),
  raw_ocr: z.string().default(""),
  corrected_text: z.string().default(""),
  ai_summary: z.string().default(""),
  medicines_json: z.array(medicineSchema).default([]),
  important_findings: z.array(z.string().trim()).default([]),
  doctor_notes: z.string().default(""),
  tags: z.array(z.string().trim()).default([]),
  important: z.boolean().default(false),
  ocr_confidence: z.number().int().min(0).max(100).nullable().default(null),
});

export type SavePrescriptionInput = z.infer<typeof savePrescriptionSchema>;

export async function savePrescriptionAction(input: SavePrescriptionInput) {
  const parsed = savePrescriptionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.errors[0]?.message ?? "Invalid prescription data",
    };
  }

  try {
    const prescription = await createPrescription(parsed.data);
    revalidatePath("/dashboard");
    revalidatePath("/prescriptions");
    revalidatePath(`/patients/${parsed.data.patient_id}`);
    return { ok: true as const, prescription };
  } catch (err) {
    return {
      ok: false as const,
      error:
        err instanceof Error ? err.message : "Failed to save prescription",
    };
  }
}

export async function updatePrescriptionAction(
  id: string,
  patch: Partial<{
    corrected_text: string;
    ai_summary: string;
    medicines_json: Array<{ name: string; dosage: string; frequency: string }>;
    important_findings: string[];
    doctor_notes: string;
    tags: string[];
    important: boolean;
  }>
) {
  try {
    const updated = await updatePrescription(id, patch);
    if (!updated) {
      return { ok: false as const, error: "Prescription not found" };
    }
    revalidatePath("/dashboard");
    revalidatePath("/prescriptions");
    revalidatePath(`/prescriptions/${id}`);
    revalidatePath(`/patients/${updated.patient_id}`);
    return { ok: true as const, prescription: updated };
  } catch (err) {
    return {
      ok: false as const,
      error:
        err instanceof Error ? err.message : "Failed to update prescription",
    };
  }
}

export async function toggleImportantPrescriptionAction(
  id: string,
  important: boolean
) {
  return updatePrescriptionAction(id, { important });
}

export async function deletePrescriptionAction(id: string, patientId: string) {
  try {
    const deleted = await deletePrescription(id);
    if (!deleted) {
      return { ok: false as const, error: "Prescription not found" };
    }
    revalidatePath("/dashboard");
    revalidatePath("/prescriptions");
    revalidatePath(`/patients/${patientId}`);
    return { ok: true as const };
  } catch (err) {
    return {
      ok: false as const,
      error:
        err instanceof Error ? err.message : "Failed to delete prescription",
    };
  }
}
