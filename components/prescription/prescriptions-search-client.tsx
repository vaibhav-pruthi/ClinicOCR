"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Star,
  Pill,
  Calendar,
  Phone,
  FileText,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/utils/cn";
import type { PrescriptionWithPatient } from "@/types";

interface PrescriptionsSearchClientProps {
  initialPrescriptions: PrescriptionWithPatient[];
}

export function PrescriptionsSearchClient({
  initialPrescriptions,
}: PrescriptionsSearchClientProps) {
  const [patientName, setPatientName] = useState("");
  const [phone, setPhone] = useState("");
  const [medicine, setMedicine] = useState("");
  const [date, setDate] = useState("");

  const filtered = useMemo(() => {
    return initialPrescriptions.filter((rx) => {
      if (
        patientName.trim() &&
        !rx.patient.name
          .toLowerCase()
          .includes(patientName.trim().toLowerCase())
      ) {
        return false;
      }
      if (
        phone.trim() &&
        !rx.patient.phone.toLowerCase().includes(phone.trim().toLowerCase())
      ) {
        return false;
      }
      if (medicine.trim()) {
        const q = medicine.trim().toLowerCase();
        const hasMed = rx.medicines_json.some((m) =>
          m.name.toLowerCase().includes(q)
        );
        if (!hasMed) return false;
      }
      if (date.trim() && rx.created_at.slice(0, 10) !== date.trim()) {
        return false;
      }
      return true;
    });
  }, [initialPrescriptions, patientName, phone, medicine, date]);

  const hasFilters = Boolean(patientName || phone || medicine || date);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Prescriptions</h1>
          <p className="text-sm text-muted-foreground">
            Search digitized records by patient name, phone number, medicine, or date.
          </p>
        </div>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setPatientName("");
              setPhone("");
              setMedicine("");
              setDate("");
            }}
          >
            <X className="h-4 w-4" />
            Clear Filters
          </Button>
        )}
      </div>

      {/* Multi-criteria Search Bar */}
      <Card>
        <CardContent className="p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Patient name..."
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="relative">
            <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Phone number..."
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="relative">
            <Pill className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Medicine name..."
              value={medicine}
              onChange={(e) => setMedicine(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <FileText className="h-10 w-10 text-muted-foreground/50 mb-3" />
            <h3 className="text-base font-semibold">
              No matching prescriptions
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {hasFilters
                ? "Try adjusting your search filters."
                : "Upload and verify your first prescription to see it here."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((rx) => (
            <Link
              key={rx.id}
              href={`/prescriptions/${rx.id}`}
              className="block rounded-xl border bg-card p-4 transition-all hover:border-primary/40 hover:shadow-sm"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-foreground">
                      {rx.patient.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      ({rx.patient.phone})
                    </span>
                    {rx.important && (
                      <Badge variant="warning">
                        <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                        Important
                      </Badge>
                    )}
                    <span className="text-xs text-muted-foreground">
                      • {formatDateTime(rx.created_at)}
                    </span>
                  </div>

                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {rx.ai_summary || "Digitized prescription"}
                  </p>

                  {rx.medicines_json.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {rx.medicines_json.map((m, i) => (
                        <Badge
                          key={`${m.name}-${i}`}
                          variant={
                            m.name.toLowerCase().startsWith("possibly")
                              ? "warning"
                              : "medical"
                          }
                        >
                          {m.name}
                          {m.dosage ? ` (${m.dosage})` : ""}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-1 sm:justify-end shrink-0">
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
    </div>
  );
}
