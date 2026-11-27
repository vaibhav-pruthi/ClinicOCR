import Link from "next/link";
import {
  Users,
  FileText,
  Star,
  Clock,
  ArrowRight,
  Upload,
  Pill,
} from "lucide-react";
import { getDashboardSummary } from "@/lib/data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DashboardActions } from "@/components/cards/dashboard-actions";
import { formatDateTime } from "@/utils/cn";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const summary = await getDashboardSummary();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Clinic Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Overview of digitized prescriptions and patient records.
          </p>
        </div>
        <DashboardActions />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Patients
            </CardTitle>
            <div className="rounded-lg bg-blue-50 p-2 text-primary">
              <Users className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{summary.totalPatients}</div>
            <Link
              href="/patients"
              className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Manage patients <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Prescriptions
            </CardTitle>
            <div className="rounded-lg bg-blue-50 p-2 text-primary">
              <FileText className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{summary.totalPrescriptions}</div>
            <Link
              href="/prescriptions"
              className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Search all records <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>

        <Card className="sm:col-span-2 lg:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Important Records
            </CardTitle>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Star className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{summary.importantCount}</div>
            <p className="mt-2 text-xs text-muted-foreground">
              Pinned to top of patient history
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="text-base">Recent Uploads</CardTitle>
            <p className="text-xs text-muted-foreground">
              Latest prescriptions digitized and verified by the doctor
            </p>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/prescriptions">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {summary.recentUploads.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Upload className="h-10 w-10 text-muted-foreground/50 mb-3" />
              <h3 className="text-sm font-semibold">No uploads yet</h3>
              <p className="mt-1 text-xs text-muted-foreground max-w-sm">
                Select a patient and upload a handwritten prescription image to extract medicines and clinical notes.
              </p>
              <Button className="mt-4" size="sm" asChild>
                <Link href="/upload">
                  <Upload className="h-4 w-4" />
                  Upload Prescription
                </Link>
              </Button>
            </div>
          ) : (
            <div className="divide-y">
              {summary.recentUploads.map((rx) => (
                <Link
                  key={rx.id}
                  href={`/prescriptions/${rx.id}`}
                  className="flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0 hover:bg-muted/40 -mx-2 px-2 rounded-lg transition-colors sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-foreground">
                        {rx.patient.name}
                      </span>
                      {rx.important && (
                        <Badge variant="warning" className="text-[10px] px-2 py-0">
                          <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                          Important
                        </Badge>
                      )}
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {formatDateTime(rx.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {rx.ai_summary || "Digitized prescription"}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {rx.medicines_json.slice(0, 3).map((med, i) => (
                      <Badge
                        key={`${med.name}-${i}`}
                        variant={
                          med.name.toLowerCase().startsWith("possibly")
                            ? "warning"
                            : "medical"
                        }
                      >
                        <Pill className="h-3 w-3" />
                        {med.name}
                      </Badge>
                    ))}
                    {rx.medicines_json.length > 3 && (
                      <Badge variant="outline">
                        +{rx.medicines_json.length - 3} more
                      </Badge>
                    )}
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
