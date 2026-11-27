import { notFound } from "next/navigation";
import { getPrescriptionById } from "@/lib/data";
import { PrescriptionDetailClient } from "@/components/prescription/prescription-detail-client";

export const dynamic = "force-dynamic";

export default async function PrescriptionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const prescription = await getPrescriptionById(id);

  if (!prescription) {
    notFound();
  }

  return <PrescriptionDetailClient prescription={prescription} />;
}
