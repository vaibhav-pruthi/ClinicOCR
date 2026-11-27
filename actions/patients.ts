"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  createPatient,
  deletePatient,
  listPatients,
  updatePatient,
} from "@/lib/data";

const patientSchema = z.object({
  name: z.string().trim().min(2, "Patient name must be at least 2 characters"),
  age: z.coerce
    .number()
    .int()
    .min(0, "Age must be 0 or greater")
    .max(130, "Age must be 130 or less"),
  gender: z.enum(["Male", "Female", "Other"], {
    errorMap: () => ({ message: "Please select a gender" }),
  }),
  phone: z
    .string()
    .trim()
    .min(7, "Phone number must be at least 7 digits")
    .max(20, "Phone number is too long"),
});

export type PatientFormValues = z.infer<typeof patientSchema>;

export async function searchPatientsAction(query?: string) {
  return listPatients(query);
}

export async function createPatientAction(values: PatientFormValues) {
  const parsed = patientSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.errors[0]?.message ?? "Invalid patient details",
    };
  }

  try {
    const patient = await createPatient(parsed.data);
    revalidatePath("/dashboard");
    revalidatePath("/patients");
    revalidatePath("/upload");
    return { ok: true as const, patient };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Failed to create patient",
    };
  }
}

export async function updatePatientAction(id: string, values: PatientFormValues) {
  const parsed = patientSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.errors[0]?.message ?? "Invalid patient details",
    };
  }

  try {
    const patient = await updatePatient(id, parsed.data);
    if (!patient) {
      return { ok: false as const, error: "Patient not found" };
    }
    revalidatePath("/dashboard");
    revalidatePath("/patients");
    revalidatePath(`/patients/${id}`);
    return { ok: true as const, patient };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Failed to update patient",
    };
  }
}

export async function deletePatientAction(id: string) {
  try {
    const deleted = await deletePatient(id);
    if (!deleted) {
      return { ok: false as const, error: "Patient not found" };
    }
    revalidatePath("/dashboard");
    revalidatePath("/patients");
    revalidatePath("/prescriptions");
    return { ok: true as const };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Failed to delete patient",
    };
  }
}
