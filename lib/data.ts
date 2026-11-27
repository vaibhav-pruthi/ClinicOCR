import { desc, eq, ilike, or } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import {
  patients as patientsTable,
  prescriptions as prescriptionsTable,
  type PatientRow,
  type PrescriptionRow,
} from "@/db/schema";
import type { MedicineItem, Patient, Prescription, PrescriptionWithPatient } from "@/types";
import {
  localCreatePatient,
  localCreatePrescription,
  localDeletePatient,
  localDeletePrescription,
  localGetPatient,
  localGetPrescription,
  localListPatients,
  localListPrescriptions,
  localUpdatePatient,
  localUpdatePrescription,
} from "./fallback-store";

function toPatient(row: PatientRow): Patient {
  return {
    id: row.id,
    name: row.name,
    age: row.age,
    gender: row.gender,
    phone: row.phone,
    created_at: row.created_at.toISOString(),
  };
}

function toPrescription(row: PrescriptionRow): Prescription {
  return {
    id: row.id,
    patient_id: row.patient_id,
    image_url: row.image_url,
    raw_ocr: row.raw_ocr,
    corrected_text: row.corrected_text,
    ai_summary: row.ai_summary,
    medicines_json: Array.isArray(row.medicines_json) ? row.medicines_json : [],
    important_findings: Array.isArray(row.important_findings) ? row.important_findings : [],
    doctor_notes: row.doctor_notes ?? "",
    tags: Array.isArray(row.tags) ? row.tags : [],
    important: Boolean(row.important),
    ocr_confidence: row.ocr_confidence ?? null,
    created_at: row.created_at.toISOString(),
  };
}

export function getSystemStatus() {
  return {
    databaseConfigured: isDatabaseConfigured(),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  };
}

export async function listPatients(query?: string): Promise<Patient[]> {
  const db = getDb();
  if (!db) return localListPatients(query);

  const trimmed = query?.trim();
  const rows = trimmed
    ? await db
        .select()
        .from(patientsTable)
        .where(
          or(
            ilike(patientsTable.name, `%${trimmed}%`),
            ilike(patientsTable.phone, `%${trimmed}%`)
          )
        )
        .orderBy(desc(patientsTable.created_at))
    : await db.select().from(patientsTable).orderBy(desc(patientsTable.created_at));

  return rows.map(toPatient);
}

export async function getPatientById(id: string): Promise<Patient | null> {
  const db = getDb();
  if (!db) return localGetPatient(id);
  const [row] = await db.select().from(patientsTable).where(eq(patientsTable.id, id));
  return row ? toPatient(row) : null;
}

export async function createPatient(input: {
  name: string;
  age: number;
  gender: string;
  phone: string;
}): Promise<Patient> {
  const db = getDb();
  if (!db) return localCreatePatient(input);
  const [row] = await db.insert(patientsTable).values(input).returning();
  return toPatient(row);
}

export async function updatePatient(
  id: string,
  input: { name: string; age: number; gender: string; phone: string }
): Promise<Patient | null> {
  const db = getDb();
  if (!db) return localUpdatePatient(id, input);
  const [row] = await db
    .update(patientsTable)
    .set(input)
    .where(eq(patientsTable.id, id))
    .returning();
  return row ? toPatient(row) : null;
}

export async function deletePatient(id: string): Promise<boolean> {
  const db = getDb();
  if (!db) return localDeletePatient(id);
  const rows = await db
    .delete(patientsTable)
    .where(eq(patientsTable.id, id))
    .returning({ id: patientsTable.id });
  return rows.length > 0;
}

export async function listPrescriptionsForPatient(patientId: string): Promise<Prescription[]> {
  const db = getDb();
  if (!db) return localListPrescriptions(patientId);
  const rows = await db
    .select()
    .from(prescriptionsTable)
    .where(eq(prescriptionsTable.patient_id, patientId))
    .orderBy(desc(prescriptionsTable.important), desc(prescriptionsTable.created_at));
  return rows.map(toPrescription);
}

export async function listPrescriptionsWithPatients(filters?: {
  patientName?: string;
  phone?: string;
  medicine?: string;
  date?: string;
}): Promise<PrescriptionWithPatient[]> {
  const db = getDb();

  if (!db) {
    const [allPrescriptions, allPatients] = await Promise.all([
      localListPrescriptions(),
      localListPatients(),
    ]);
    const patientMap = new Map(allPatients.map((p) => [p.id, p]));
    let combined: PrescriptionWithPatient[] = allPrescriptions
      .map((rx) => {
        const patient = patientMap.get(rx.patient_id);
        if (!patient) return null;
        return { ...rx, patient };
      })
      .filter((item): item is PrescriptionWithPatient => item !== null);

    if (filters?.patientName?.trim()) {
      const q = filters.patientName.trim().toLowerCase();
      combined = combined.filter((item) => item.patient.name.toLowerCase().includes(q));
    }
    if (filters?.phone?.trim()) {
      const q = filters.phone.trim().toLowerCase();
      combined = combined.filter((item) => item.patient.phone.toLowerCase().includes(q));
    }
    if (filters?.medicine?.trim()) {
      const q = filters.medicine.trim().toLowerCase();
      combined = combined.filter((item) =>
        item.medicines_json.some((m) => m.name.toLowerCase().includes(q))
      );
    }
    if (filters?.date?.trim()) {
      const targetDate = filters.date.trim();
      combined = combined.filter((item) => item.created_at.slice(0, 10) === targetDate);
    }
    return combined;
  }

  // Optimized single JOIN query on PostgreSQL
  const rows = await db
    .select({
      prescription: prescriptionsTable,
      patient: patientsTable,
    })
    .from(prescriptionsTable)
    .innerJoin(patientsTable, eq(prescriptionsTable.patient_id, patientsTable.id))
    .orderBy(desc(prescriptionsTable.important), desc(prescriptionsTable.created_at));

  let combined = rows.map(({ prescription, patient }) => ({
    ...toPrescription(prescription),
    patient: toPatient(patient),
  }));

  if (filters?.patientName?.trim()) {
    const q = filters.patientName.trim().toLowerCase();
    combined = combined.filter((item) => item.patient.name.toLowerCase().includes(q));
  }
  if (filters?.phone?.trim()) {
    const q = filters.phone.trim().toLowerCase();
    combined = combined.filter((item) => item.patient.phone.toLowerCase().includes(q));
  }
  if (filters?.medicine?.trim()) {
    const q = filters.medicine.trim().toLowerCase();
    combined = combined.filter((item) =>
      item.medicines_json.some((m) => m.name.toLowerCase().includes(q))
    );
  }
  if (filters?.date?.trim()) {
    const targetDate = filters.date.trim();
    combined = combined.filter((item) => item.created_at.slice(0, 10) === targetDate);
  }

  return combined;
}

export async function getPrescriptionById(
  id: string
): Promise<PrescriptionWithPatient | null> {
  const db = getDb();
  if (!db) {
    const rx = await localGetPrescription(id);
    if (!rx) return null;
    const patient = await localGetPatient(rx.patient_id);
    if (!patient) return null;
    return { ...rx, patient };
  }

  const [row] = await db
    .select({
      prescription: prescriptionsTable,
      patient: patientsTable,
    })
    .from(prescriptionsTable)
    .innerJoin(patientsTable, eq(prescriptionsTable.patient_id, patientsTable.id))
    .where(eq(prescriptionsTable.id, id));

  if (!row) return null;

  return {
    ...toPrescription(row.prescription),
    patient: toPatient(row.patient),
  };
}

export async function createPrescription(input: {
  patient_id: string;
  image_url: string;
  raw_ocr: string;
  corrected_text: string;
  ai_summary: string;
  medicines_json: MedicineItem[];
  important_findings: string[];
  doctor_notes: string;
  tags: string[];
  important: boolean;
  ocr_confidence: number | null;
}): Promise<Prescription> {
  const db = getDb();
  if (!db) return localCreatePrescription(input);
  const [row] = await db.insert(prescriptionsTable).values(input).returning();
  return toPrescription(row);
}

export async function updatePrescription(
  id: string,
  patch: Partial<{
    corrected_text: string;
    ai_summary: string;
    medicines_json: MedicineItem[];
    important_findings: string[];
    doctor_notes: string;
    tags: string[];
    important: boolean;
  }>
): Promise<Prescription | null> {
  const db = getDb();
  if (!db) return localUpdatePrescription(id, patch);
  const [row] = await db
    .update(prescriptionsTable)
    .set(patch)
    .where(eq(prescriptionsTable.id, id))
    .returning();
  return row ? toPrescription(row) : null;
}

export async function deletePrescription(id: string): Promise<boolean> {
  const db = getDb();
  if (!db) return localDeletePrescription(id);
  const rows = await db
    .delete(prescriptionsTable)
    .where(eq(prescriptionsTable.id, id))
    .returning({ id: prescriptionsTable.id });
  return rows.length > 0;
}

export async function getDashboardSummary() {
  const [patients, prescriptions] = await Promise.all([
    listPatients(),
    listPrescriptionsWithPatients(),
  ]);

  const recentUploads = [...prescriptions]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 6);

  return {
    totalPatients: patients.length,
    totalPrescriptions: prescriptions.length,
    importantCount: prescriptions.filter((p) => p.important).length,
    recentUploads,
  };
}
