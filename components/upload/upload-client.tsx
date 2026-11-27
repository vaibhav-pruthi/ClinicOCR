"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Upload,
  Sparkles,
  UserPlus,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
  Star,
  Save,
  Eye,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { NativeSelect } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PatientFormDialog } from "@/components/forms/patient-form-dialog";
import { savePrescriptionAction } from "@/actions/prescriptions";
import type {
  ImageQualityReport,
  MedicineItem,
  OcrConfidenceLevel,
  Patient,
} from "@/types";

interface UploadClientProps {
  initialPatients: Patient[];
  defaultPatientId?: string;
}

interface AnalysisPayload {
  image_url: string;
  preprocessed_preview_url: string;
  quality: ImageQualityReport;
  ocr: {
    raw_ocr: string;
    confidence_score: number;
    confidence_level: OcrConfidenceLevel;
    uncertain_words: string[];
  };
  ai: {
    corrected_text: string;
    summary: string;
    medicines: MedicineItem[];
    important_findings: string[];
    tags: string[];
  };
  used_ai_fallback: boolean;
  warning: string | null;
}

function renderHighlightedOcr(rawText: string, uncertainWords: string[]) {
  if (!rawText) return <span className="text-muted-foreground italic">No text detected.</span>;
  if (uncertainWords.length === 0) return rawText;

  const uncertainSet = new Set(uncertainWords.map((w) => w.toLowerCase()));
  const tokens = rawText.split(/(\s+)/);

  return tokens.map((token, idx) => {
    const cleaned = token.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, "").toLowerCase();
    if (cleaned && uncertainSet.has(cleaned)) {
      return (
        <mark
          key={idx}
          className="rounded bg-amber-200/80 px-0.5 text-amber-950"
          title="Low OCR confidence — please verify"
        >
          {token}
        </mark>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

export function UploadClient({
  initialPatients,
  defaultPatientId,
}: UploadClientProps) {
  const router = useRouter();
  const [patients, setPatients] = useState<Patient[]>(initialPatients);
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    defaultPatientId || initialPatients[0]?.id || ""
  );
  const [patientDialogOpen, setPatientDialogOpen] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [qualityCheck, setQualityCheck] = useState<ImageQualityReport | null>(null);
  const [checkingQuality, setCheckingQuality] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisPayload | null>(null);

  // Doctor-editable fields
  const [correctedText, setCorrectedText] = useState("");
  const [aiSummary, setAiSummary] = useState("");
  const [medicines, setMedicines] = useState<MedicineItem[]>([]);
  const [findingsText, setFindingsText] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [doctorNotes, setDoctorNotes] = useState("");
  const [important, setImportant] = useState(false);

  const handleFileSelected = async (chosen: File | null) => {
    if (!chosen) return;
    const valid = ["image/jpeg", "image/jpg", "image/png"].includes(
      chosen.type.toLowerCase()
    );
    if (!valid) {
      toast.error("Please select a JPG, JPEG, or PNG image.");
      return;
    }

    setFile(chosen);
    setAnalysis(null);
    setQualityCheck(null);

    const reader = new FileReader();
    reader.onload = () => setLocalPreview(reader.result as string);
    reader.readAsDataURL(chosen);

    // Phase 2: Smart Image Quality Check before OCR
    setCheckingQuality(true);
    try {
      const fd = new FormData();
      fd.append("file", chosen);
      const res = await fetch("/api/quality-check", { method: "POST", body: fd });
      if (res.ok) {
        const data = await res.json();
        setQualityCheck(data.quality);
      }
    } catch {
      // Non-blocking quality check
    } finally {
      setCheckingQuality(false);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedPatientId) {
      toast.error("Please select or add a patient first.");
      return;
    }
    if (!file) {
      toast.error("Please upload a prescription image first.");
      return;
    }

    setAnalyzing(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/analyze", { method: "POST", body: fd });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Analysis failed");
        return;
      }

      const payload = data as AnalysisPayload;
      setAnalysis(payload);
      setCorrectedText(payload.ai.corrected_text);
      setAiSummary(payload.ai.summary);
      setMedicines(payload.ai.medicines);
      setFindingsText(payload.ai.important_findings.join("\n"));
      setTagsText(payload.ai.tags.join(", "));
      setDoctorNotes("");
      setImportant(false);

      if (payload.warning) {
        toast.warning(payload.warning);
      } else {
        toast.success("Prescription analyzed — ready for doctor review.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to analyze image");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSave = async () => {
    if (!analysis || !selectedPatientId) return;

    setSaving(true);
    const cleanedMedicines = medicines
      .map((m) => ({
        name: m.name.trim(),
        dosage: m.dosage.trim(),
        frequency: m.frequency.trim(),
      }))
      .filter((m) => m.name.length > 0);

    const findings = findingsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const tags = tagsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await savePrescriptionAction({
      patient_id: selectedPatientId,
      image_url: analysis.image_url,
      raw_ocr: analysis.ocr.raw_ocr,
      corrected_text: correctedText,
      ai_summary: aiSummary,
      medicines_json: cleanedMedicines,
      important_findings: findings,
      doctor_notes: doctorNotes,
      tags,
      important,
      ocr_confidence: analysis.ocr.confidence_score,
    });

    setSaving(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success("Prescription verified and saved to patient history.");
    router.push(`/prescriptions/${res.prescription.id}`);
  };

  const confidenceVariant =
    analysis?.ocr.confidence_level === "Excellent"
      ? "success"
      : analysis?.ocr.confidence_level === "Good"
        ? "medical"
        : "warning";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Upload & Digitize Prescription
        </h1>
        <p className="text-sm text-muted-foreground">
          Select a patient, upload a prescription photo, and review AI-structured results before saving.
        </p>
      </div>

      {/* Step 1 & 2: Patient Selection + Image Upload */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">1. Patient & Image</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="patient-select">Select Patient</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs text-primary"
                  onClick={() => setPatientDialogOpen(true)}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  New Patient
                </Button>
              </div>
              <NativeSelect
                id="patient-select"
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
              >
                {patients.length === 0 ? (
                  <option value="">No patients yet — add one first</option>
                ) : (
                  patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.age}y, {p.gender}) — {p.phone}
                    </option>
                  ))
                )}
              </NativeSelect>
            </div>

            <div className="space-y-2">
              <Label htmlFor="rx-file">Prescription Image (JPG, JPEG, PNG)</Label>
              <label
                htmlFor="rx-file"
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-primary/25 bg-accent/30 px-4 py-8 text-center transition-colors hover:border-primary/50 hover:bg-accent/50"
              >
                <Upload className="h-8 w-8 text-primary mb-2" />
                <span className="text-sm font-medium text-foreground">
                  {file ? file.name : "Click to upload prescription image"}
                </span>
                <span className="mt-1 text-xs text-muted-foreground">
                  Supports JPG, JPEG, PNG
                </span>
                <input
                  id="rx-file"
                  type="file"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  className="sr-only"
                  onChange={(e) =>
                    handleFileSelected(e.target.files?.[0] ?? null)
                  }
                />
              </label>
            </div>

            {/* Smart Image Quality Check */}
            {checkingQuality && (
              <div className="flex items-center gap-2 rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                Checking image quality (lighting, sharpness, framing)...
              </div>
            )}

            {qualityCheck && (
              <div
                className={`rounded-xl border p-3.5 text-xs space-y-2 ${
                  qualityCheck.warnings.length > 0
                    ? "border-amber-300 bg-amber-50/80 text-amber-950"
                    : "border-emerald-200 bg-emerald-50/80 text-emerald-950"
                }`}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    {qualityCheck.warnings.length > 0 ? (
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    )}
                    Image Quality Score: {qualityCheck.score}/100
                  </span>
                  <span className="font-normal text-muted-foreground">
                    {qualityCheck.width}×{qualityCheck.height}px
                  </span>
                </div>
                {qualityCheck.warnings.length > 0 ? (
                  <ul className="space-y-1 pl-5 list-disc">
                    {qualityCheck.warnings.map((w, idx) => (
                      <li key={idx}>
                        <strong>{w.label}:</strong> {w.detail}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>Image looks clear and well-framed for Tesseract OCR.</p>
                )}
              </div>
            )}

            <Button
              className="w-full"
              size="lg"
              onClick={handleAnalyze}
              disabled={!file || !selectedPatientId || analyzing}
            >
              {analyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Preprocessing, Running OCR & Gemini AI...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Analyze Prescription
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Image Preview / Raw OCR */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              <span>2. Image Preview & Raw OCR Output</span>
              {analysis && (
                <Badge variant={confidenceVariant}>
                  OCR Confidence: {analysis.ocr.confidence_level} (
                  {analysis.ocr.confidence_score}%)
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!localPreview ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-20 text-center text-muted-foreground">
                <Eye className="h-8 w-8 mb-2 opacity-40" />
                <p className="text-sm">
                  Upload a prescription image to preview and inspect raw OCR output.
                </p>
              </div>
            ) : (
              <Tabs defaultValue={analysis ? "raw-ocr" : "original"}>
                <TabsList>
                  <TabsTrigger value="original">Original Image</TabsTrigger>
                  {analysis?.preprocessed_preview_url && (
                    <TabsTrigger value="preprocessed">
                      Preprocessed (OCR)
                    </TabsTrigger>
                  )}
                  {analysis && (
                    <TabsTrigger value="raw-ocr">Raw OCR Text</TabsTrigger>
                  )}
                </TabsList>

                <TabsContent value="original">
                  <div className="overflow-hidden rounded-xl border bg-slate-50">
                    <img
                      src={localPreview}
                      alt="Uploaded prescription"
                      className="max-h-[420px] w-full object-contain"
                    />
                  </div>
                </TabsContent>

                {analysis?.preprocessed_preview_url && (
                  <TabsContent value="preprocessed">
                    <div className="overflow-hidden rounded-xl border bg-slate-50">
                      <img
                        src={analysis.preprocessed_preview_url}
                        alt="Preprocessed prescription"
                        className="max-h-[420px] w-full object-contain"
                      />
                    </div>
                  </TabsContent>
                )}

                {analysis && (
                  <TabsContent value="raw-ocr" className="space-y-3">
                    <div className="rounded-xl border bg-slate-50 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap max-h-[340px] overflow-y-auto">
                      {renderHighlightedOcr(
                        analysis.ocr.raw_ocr,
                        analysis.ocr.uncertain_words
                      )}
                    </div>
                    {analysis.ocr.uncertain_words.length > 0 && (
                      <p className="text-xs text-amber-800">
                        Highlighted words had lower OCR confidence — please verify them in the Doctor Review section below.
                      </p>
                    )}
                  </TabsContent>
                )}
              </Tabs>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Step 3: Doctor Review & Edit */}
      {analysis && (
        <Card className="border-primary/30 shadow-md">
          <CardHeader className="border-b bg-accent/30">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <CardTitle className="text-lg flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  3. Doctor Review & Verification
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Review and edit all AI-extracted details. Nothing is saved until you click Save Record.
                </p>
              </div>
              <Button
                type="button"
                variant={important ? "default" : "outline"}
                size="sm"
                onClick={() => setImportant((v) => !v)}
              >
                <Star
                  className={`h-4 w-4 ${important ? "fill-amber-300 text-amber-300" : ""}`}
                />
                {important ? "Marked Important" : "Mark as Important"}
              </Button>
            </div>
          </CardHeader>

          <CardContent className="p-6 space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="corrected-text">Corrected Prescription Text</Label>
                <Textarea
                  id="corrected-text"
                  rows={6}
                  value={correctedText}
                  onChange={(e) => setCorrectedText(e.target.value)}
                  placeholder="Full corrected prescription text..."
                />
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="ai-summary">Clinical Summary</Label>
                  <Textarea
                    id="ai-summary"
                    rows={3}
                    value={aiSummary}
                    onChange={(e) => setAiSummary(e.target.value)}
                    placeholder="Concise summary of diagnosis and treatment..."
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="doctor-notes">Doctor Notes</Label>
                  <Textarea
                    id="doctor-notes"
                    rows={2}
                    value={doctorNotes}
                    onChange={(e) => setDoctorNotes(e.target.value)}
                    placeholder="e.g. Follow-up after 5 days, increase fluids..."
                  />
                </div>
              </div>
            </div>

            {/* Smart Medicines Editor */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Extracted Medicines</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setMedicines((prev) => [
                      ...prev,
                      { name: "", dosage: "", frequency: "" },
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Medicine
                </Button>
              </div>

              {medicines.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {medicines
                    .filter((m) => m.name.trim())
                    .map((m, idx) => (
                      <Badge
                        key={idx}
                        variant={
                          m.name.toLowerCase().startsWith("possibly")
                            ? "warning"
                            : "medical"
                        }
                      >
                        {m.name}
                        {m.dosage ? ` • ${m.dosage}` : ""}
                      </Badge>
                    ))}
                </div>
              )}

              <div className="space-y-2">
                {medicines.map((med, idx) => (
                  <div
                    key={idx}
                    className="grid gap-2 sm:grid-cols-12 items-center rounded-lg border bg-muted/20 p-2.5"
                  >
                    <div className="sm:col-span-5">
                      <Input
                        placeholder="Medicine name (e.g. Paracetamol)"
                        value={med.name}
                        onChange={(e) =>
                          setMedicines((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, name: e.target.value } : item
                            )
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Input
                        placeholder="Dosage (e.g. 500mg)"
                        value={med.dosage}
                        onChange={(e) =>
                          setMedicines((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, dosage: e.target.value } : item
                            )
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Input
                        placeholder="Frequency (e.g. BID x 5d)"
                        value={med.frequency}
                        onChange={(e) =>
                          setMedicines((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, frequency: e.target.value }
                                : item
                            )
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                          setMedicines((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="important-findings">
                  Important Findings (one per line)
                </Label>
                <Textarea
                  id="important-findings"
                  rows={3}
                  value={findingsText}
                  onChange={(e) => setFindingsText(e.target.value)}
                  placeholder="e.g. High fever (102°F)"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="rx-tags">Tags (comma-separated)</Label>
                <Input
                  id="rx-tags"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="Fever, Antibiotic, Pediatric"
                />
                <div className="flex flex-wrap gap-1 pt-1">
                  {tagsText
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .map((t) => (
                      <Badge key={t} variant="secondary">
                        {t}
                      </Badge>
                    ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAnalysis(null)}
              >
                Discard
              </Button>
              <Button type="button" size="lg" onClick={handleSave} disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving Record...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Verify & Save Prescription
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <PatientFormDialog
        open={patientDialogOpen}
        onOpenChange={setPatientDialogOpen}
        onSuccess={(created) => {
          setPatients((prev) => [created, ...prev]);
          setSelectedPatientId(created.id);
        }}
      />
    </div>
  );
}
