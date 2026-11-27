import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Phone,
  Upload,
  Star,
  FileText,
  Calendar,
  Pill,
} from "lucide-react";
import { getPatientById, listPrescriptionsForPatient } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatDateTime } from "@/utils/cn";

export const dynamic = "force-dynamic";

export default async function PatientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const patient = await getPatientById(id);

  if (!patient) {
    notFound();
  }

  const prescriptions = await listPrescriptionsForPatient(id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/patients"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Patients
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">{patient.name}</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Badge variant="secondary">
              {patient.age} yrs • {patient.gender}
            </Badge>
            <span className="inline-flex items-center gap-1">
              <Phone className="h-3.5 w-3.5" />
              {patient.phone}
            </span>
            <span>• Registered {formatDate(patient.created_at)}</span>
          </div>
        </div>

        <Button asChild>
          <Link href={`/upload?patientId=${patient.id}`}>
            <Upload className="h-4 w-4" />
            Upload Prescription
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center justify-between">
            <span>Prescription History ({prescriptions.length})</span>
            <span className="text-xs font-normal text-muted-foreground">
              ⭐ Important records are pinned to the top
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {prescriptions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FileText className="h-10 w-10 text-muted-foreground/50 mb-3" />
              <p className="text-sm font-medium">No prescriptions digitized yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Upload a handwritten prescription to start building {patient.name}&apos;s digital record.
              </p>
              <Button className="mt-4" size="sm" asChild>
                <Link href={`/upload?patientId=${patient.id}`}>
                  <Upload className="h-4 w-4" />
                  Upload First Prescription
                </Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {prescriptions.map((rx) => (
                <Link
                  key={rx.id}
                  href={`/prescriptions/${rx.id}`}
                  className="block rounded-xl border bg-card p-4 transition-all hover:border-primary/40 hover:shadow-sm"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {rx.important && (
                          <Badge variant="warning" className="gap-1">
                            <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                            Important
                          </Badge>
                        )}
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDateTime(rx.created_at)}
                        </span>
                      </div>

                      <p className="text-sm font-medium text-foreground line-clamp-2">
                        {rx.ai_summary || "No summary provided"}
                      </p>

                      {rx.medicines_json.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <Pill className="h-3.5 w-3.5 text-primary shrink-0" />
                          {rx.medicines_json.map((med, i) => {
                            const uncertain = med.name
                              .toLowerCase()
                              .startsWith("possibly");
                            return (
                              <Badge
                                key={`${med.name}-${i}`}
                                variant={uncertain ? "warning" : "medical"}
                              >
                                {med.name}
                                {med.dosage ? ` (${med.dosage})` : ""}
                              </Badge>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1 sm:justify-end">
                      {rx.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-[11px]">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
