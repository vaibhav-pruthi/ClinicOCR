import { listPatients } from "@/lib/data";
import { PatientsClient } from "@/components/cards/patients-client";

export const dynamic = "force-dynamic";

export default async function PatientsPage() {
  const patients = await listPatients();
  return <PatientsClient initialPatients={patients} />;
}
