import { listPrescriptionsWithPatients } from "@/lib/data";
import { PrescriptionsSearchClient } from "@/components/prescription/prescriptions-search-client";

export const dynamic = "force-dynamic";

export default async function PrescriptionsPage() {
  const prescriptions = await listPrescriptionsWithPatients();
  return <PrescriptionsSearchClient initialPrescriptions={prescriptions} />;
}
