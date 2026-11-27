"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  UserPlus,
  Pencil,
  Trash2,
  Phone,
  User,
  FileText,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PatientFormDialog } from "@/components/forms/patient-form-dialog";
import { deletePatientAction } from "@/actions/patients";
import { formatDate } from "@/utils/cn";
import type { Patient } from "@/types";

interface PatientsClientProps {
  initialPatients: Patient[];
}

export function PatientsClient({ initialPatients }: PatientsClientProps) {
  const router = useRouter();
  const [patients, setPatients] = useState<Patient[]>(initialPatients);
  const [query, setQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = patients.filter((p) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      p.name.toLowerCase().includes(q) || p.phone.toLowerCase().includes(q)
    );
  });

  const handleSuccess = (saved: Patient) => {
    setPatients((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      if (exists) {
        return prev.map((p) => (p.id === saved.id ? saved : p));
      }
      return [saved, ...prev];
    });
    router.refresh();
  };

  const handleDelete = async (patient: Patient) => {
    if (
      !window.confirm(
        `Delete ${patient.name} and all their prescriptions? This cannot be undone.`
      )
    ) {
      return;
    }
    setDeletingId(patient.id);
    const res = await deletePatientAction(patient.id);
    setDeletingId(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Deleted ${patient.name}`);
    setPatients((prev) => prev.filter((p) => p.id !== patient.id));
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Patients</h1>
          <p className="text-sm text-muted-foreground">
            Manage patient profiles and open their prescription history.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingPatient(null);
            setDialogOpen(true);
          }}
        >
          <UserPlus className="h-4 w-4" />
          Add Patient
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by patient name or phone..."
          className="pl-9"
        />
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <User className="h-10 w-10 text-muted-foreground/50 mb-3" />
            <h3 className="text-base font-semibold">No patients found</h3>
            <p className="mt-1 text-sm text-muted-foreground max-w-sm">
              {query
                ? "Try a different name or phone number."
                : "Add your first patient to start digitizing prescriptions."}
            </p>
            {!query && (
              <Button
                className="mt-4"
                onClick={() => {
                  setEditingPatient(null);
                  setDialogOpen(true);
                }}
              >
                <UserPlus className="h-4 w-4" />
                Add First Patient
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((patient) => (
            <Card
              key={patient.id}
              className="group hover:shadow-md transition-shadow"
            >
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/patients/${patient.id}`}
                      className="text-base font-semibold hover:text-primary transition-colors"
                    >
                      {patient.name}
                    </Link>
                    <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <Badge variant="secondary">
                        {patient.age} yrs • {patient.gender}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${patient.name}`}
                      onClick={() => {
                        setEditingPatient(patient);
                        setDialogOpen(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${patient.name}`}
                      disabled={deletingId === patient.id}
                      onClick={() => handleDelete(patient)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5" />
                    {patient.phone}
                  </span>
                  <span>Added {formatDate(patient.created_at)}</span>
                </div>

                <div className="flex items-center gap-2 pt-1 border-t">
                  <Button variant="outline" size="sm" className="flex-1" asChild>
                    <Link href={`/patients/${patient.id}`}>
                      <FileText className="h-3.5 w-3.5" />
                      History
                    </Link>
                  </Button>
                  <Button size="sm" className="flex-1" asChild>
                    <Link href={`/upload?patientId=${patient.id}`}>
                      <Upload className="h-3.5 w-3.5" />
                      Upload Rx
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <PatientFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        patient={editingPatient}
        onSuccess={handleSuccess}
      />
    </div>
  );
}
