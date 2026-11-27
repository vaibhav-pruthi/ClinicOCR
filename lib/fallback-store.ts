import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import type { Patient, Prescription } from "@/types";

interface LocalStoreData {
  patients: Patient[];
  prescriptions: Prescription[];
}

const STORE_PATH = path.join(process.cwd(), ".next", "clinicocr-local-store.json");

async function readStore(): Promise<LocalStoreData> {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as LocalStoreData;
    return {
      patients: Array.isArray(parsed.patients) ? parsed.patients : [],
      prescriptions: Array.isArray(parsed.prescriptions) ? parsed.prescriptions : [],
    };
  } catch {
    return { patients: [], prescriptions: [] };
  }
}

async function writeStore(data: LocalStoreData): Promise<void> {
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(data, null, 2), "utf-8");
}

export async function localListPatients(query?: string): Promise<Patient[]> {
  const store = await readStore();
  const sorted = [...store.patients].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  if (!query?.trim()) return sorted;
  const q = query.trim().toLowerCase();
  return sorted.filter(
    (p) => p.name.toLowerCase().includes(q) || p.phone.toLowerCase().includes(q)
  );
}

export async function localGetPatient(id: string): Promise<Patient | null> {
  const store = await readStore();
  return store.patients.find((p) => p.id === id) ?? null;
}

export async function localCreatePatient(input: {
  name: string;
  age: number;
  gender: string;
  phone: string;
}): Promise<Patient> {
  const store = await readStore();
  const patient: Patient = {
    id: crypto.randomUUID(),
    name: input.name,
    age: input.age,
    gender: input.gender,
    phone: input.phone,
    created_at: new Date().toISOString(),
  };
  store.patients.push(patient);
  await writeStore(store);
  return patient;
}

export async function localUpdatePatient(
  id: string,
  input: { name: string; age: number; gender: string; phone: string }
): Promise<Patient | null> {
  const store = await readStore();
  const idx = store.patients.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  store.patients[idx] = { ...store.patients[idx], ...input };
  await writeStore(store);
  return store.patients[idx];
}

export async function localDeletePatient(id: string): Promise<boolean> {
  const store = await readStore();
  const prevLen = store.patients.length;
  store.patients = store.patients.filter((p) => p.id !== id);
  store.prescriptions = store.prescriptions.filter((rx) => rx.patient_id !== id);
  if (store.patients.length === prevLen) return false;
  await writeStore(store);
  return true;
}

export async function localListPrescriptions(patientId?: string): Promise<Prescription[]> {
  const store = await readStore();
  let list = [...store.prescriptions];
  if (patientId) {
    list = list.filter((rx) => rx.patient_id === patientId);
  }
  return list.sort((a, b) => {
    if (a.important !== b.important) return a.important ? -1 : 1;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

export async function localGetPrescription(id: string): Promise<Prescription | null> {
  const store = await readStore();
  return store.prescriptions.find((rx) => rx.id === id) ?? null;
}

export async function localCreatePrescription(
  input: Omit<Prescription, "id" | "created_at">
): Promise<Prescription> {
  const store = await readStore();
  const rx: Prescription = {
    ...input,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  store.prescriptions.push(rx);
  await writeStore(store);
  return rx;
}

export async function localUpdatePrescription(
  id: string,
  patch: Partial<Omit<Prescription, "id" | "patient_id" | "created_at">>
): Promise<Prescription | null> {
  const store = await readStore();
  const idx = store.prescriptions.findIndex((rx) => rx.id === id);
  if (idx === -1) return null;
  store.prescriptions[idx] = { ...store.prescriptions[idx], ...patch };
  await writeStore(store);
  return store.prescriptions[idx];
}

export async function localDeletePrescription(id: string): Promise<boolean> {
  const store = await readStore();
  const prevLen = store.prescriptions.length;
  store.prescriptions = store.prescriptions.filter((rx) => rx.id !== id);
  if (store.prescriptions.length === prevLen) return false;
  await writeStore(store);
  return true;
}
