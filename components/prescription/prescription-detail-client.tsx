"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Download,
  Star,
  Trash2,
  Save,
  Pill,
  FileText,
  Calendar,
  Phone,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  deletePrescriptionAction,
  toggleImportantPrescriptionAction,
  updatePrescriptionAction,
} from "@/actions/prescriptions";
import { exportPrescriptionPdf } from "@/lib/pdf";
import { formatDateTime } from "@/utils/cn";
import type { PrescriptionWithPatient } from "@/types";

interface PrescriptionDetailClientProps {
  prescription: PrescriptionWithPatient;
}

export function PrescriptionDetailClient({
  prescription: initial,
}: PrescriptionDetailClientProps) {
  const router = useRouter();
  const [rx, setRx] = useState(initial);
  const [correctedText, setCorrectedText] = useState(initial.corrected_text);
  const [aiSummary, setAiSummary] = useState(initial.ai_summary);
  const [doctorNotes, setDoctorNotes] = useState(initial.doctor_notes);
  const [tagsText, setTagsText] = useState(initial.tags.join(", "));
  const [saving, setSaving] = useState(false);

  const handleToggleImportant = async () => {
    const nextVal = !rx.important;
    setRx((prev) => ({ ...prev, important: nextVal }));
    const res = await toggleImportantPrescriptionAction(rx.id, nextVal);
    if (!res.ok) {
      setRx((prev) => ({ ...prev, important: !nextVal }));
      toast.error(res.error);
      return;
    }
    toast.success(
      nextVal ? "Marked as Important" : "Removed Important flag"
    );
    router.refresh();
  };

  const handleSaveEdits = async () => {
    setSaving(true);
    const tags = tagsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await updatePrescriptionAction(rx.id, {
      corrected_text: correctedText,
      ai_summary: aiSummary,
      doctor_notes: doctorNotes,
      tags,
    });
    setSaving(false);

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    setRx((prev) => ({
      ...prev,
      corrected_text: correctedText,
      ai_summary: aiSummary,
      doctor_notes: doctorNotes,
      tags,
    }));
    toast.success("Prescription updates saved");
    router.refresh();
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this prescription record permanently?")) return;
    const res = await deletePrescriptionAction(rx.id, rx.patient_id);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Prescription deleted");
    router.push(`/patients/${rx.patient_id}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <Link
            href={`/patients/${rx.patient_id}`}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to {rx.patient.name}
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">
              Prescription Record
            </h1>
            {rx.important && (
              <Badge variant="warning">
                <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                Important
              </Badge>
            )}
            {rx.ocr_confidence !== null && (
              <Badge
                variant={
                  rx.ocr_confidence >= 80
                    ? "success"
                    : rx.ocr_confidence >= 60
                      ? "medical"
                      : "warning"
                }
              >
                OCR Confidence: {rx.ocr_confidence}%
              </Badge>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span>
              Patient:{" "}
              <strong className="text-foreground">{rx.patient.name}</strong> (
              {rx.patient.age}y, {rx.patient.gender})
            </span>
            <span className="inline-flex items-center gap-1">
              <Phone className="h-3 w-3" />
              {rx.patient.phone}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatDateTime(rx.created_at)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={rx.important ? "default" : "outline"}
            size="sm"
            onClick={handleToggleImportant}
          >
            <Star
              className={`h-4 w-4 ${rx.important ? "fill-amber-300 text-amber-300" : ""}`}
            />
            {rx.important ? "Important" : "Mark Important"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportPrescriptionPdf({ ...rx, corrected_text: correctedText, ai_summary: aiSummary, doctor_notes: doctorNotes })}
          >
            <Download className="h-4 w-4" />
            Export PDF
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Delete prescription"
            onClick={handleDelete}
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Original Image + Unmodified Raw OCR */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">Original & Raw OCR</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="image">
              <TabsList className="w-full">
                <TabsTrigger value="image" className="flex-1">
                  Original Image
                </TabsTrigger>
                <TabsTrigger value="raw" className="flex-1">
                  Raw OCR Output
                </TabsTrigger>
              </TabsList>

              <TabsContent value="image">
                <div className="overflow-hidden rounded-xl border bg-slate-50">
                  <img
                    src={rx.image_url}
                    alt="Prescription scan"
                    className="max-h-[480px] w-full object-contain"
                  />
                </div>
              </TabsContent>

              <TabsContent value="raw">
                <div className="rounded-xl border bg-slate-50 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap max-h-[480px] overflow-y-auto">
                  {rx.raw_ocr || "No raw OCR text recorded."}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Right: Structured Details & Editable Notes */}
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Pill className="h-4 w-4 text-primary" />
                Prescribed Medicines
              </CardTitle>
            </CardHeader>
            <CardContent>
              {rx.medicines_json.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No structured medicines recorded.
                </p>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {rx.medicines_json.map((med, i) => (
                      <Badge
                        key={`${med.name}-${i}`}
                        variant={
                          med.name.toLowerCase().startsWith("possibly")
                            ? "warning"
                            : "medical"
                        }
                      >
                        {med.name}
                      </Badge>
                    ))}
                  </div>
                  <div className="divide-y rounded-lg border">
                    {rx.medicines_json.map((med, i) => (
                      <div
                        key={i}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm"
                      >
                        <span className="font-medium">{med.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {[med.dosage, med.frequency]
                            .filter(Boolean)
                            .join(" • ") || "Dosage/frequency not specified"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {rx.important_findings.length > 0 && (
                <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50/70 p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-900">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Important Findings
                  </div>
                  <ul className="list-disc pl-5 text-xs text-blue-900 space-y-0.5">
                    {rx.important_findings.map((f, idx) => (
                      <li key={idx}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                Clinical Text & Doctor Notes
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="detail-summary">AI Clinical Summary</Label>
                <Textarea
                  id="detail-summary"
                  rows={2}
                  value={aiSummary}
                  onChange={(e) => setAiSummary(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="detail-corrected">Corrected Text</Label>
                <Textarea
                  id="detail-corrected"
                  rows={5}
                  value={correctedText}
                  onChange={(e) => setCorrectedText(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="detail-notes">Doctor Notes</Label>
                <Textarea
                  id="detail-notes"
                  rows={3}
                  value={doctorNotes}
                  onChange={(e) => setDoctorNotes(e.target.value)}
                  placeholder="Add personal follow-up notes..."
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="detail-tags">Tags (comma-separated)</Label>
                <Input
                  id="detail-tags"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                />
              </div>

              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveEdits} disabled={saving}>
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
