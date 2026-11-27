import { listPatients } from "@/lib/data";
import { UploadClient } from "@/components/upload/upload-client";

export const dynamic = "force-dynamic";

export default async function UploadPage({
  searchParams,
}: {
  searchParams: Promise<{ patientId?: string }>;
}) {
  const [{ patientId }, patients] = await Promise.all([
    searchParams,
    listPatients(),
  ]);

  return (
    <UploadClient
      initialPatients={patients}
      defaultPatientId={patientId}
    />
  );
}
