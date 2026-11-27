import { jsPDF } from "jspdf";
import type { PrescriptionWithPatient } from "@/types";
import { formatDateTime } from "@/utils/cn";

/**
 * Generates and downloads a clean PDF report containing:
 * Patient info, Corrected Text, AI Summary, Medicines, and Doctor Notes.
 */
export function exportPrescriptionPdf(rx: PrescriptionWithPatient) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed = 24) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 48) {
      doc.addPage();
      y = 48;
    }
  };

  const addSectionTitle = (title: string) => {
    ensureSpace(32);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 76, 156);
    doc.text(title.toUpperCase(), margin, y);
    y += 16;
  };

  const addWrappedText = (text: string, fontSize = 10) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(fontSize);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(text || "—", maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(16);
      doc.text(line, margin, y);
      y += 14;
    }
    y += 8;
  };

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(15, 76, 156);
  doc.text("ClinicOCR — Digitized Prescription Report", margin, y);
  y += 20;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`Generated: ${formatDateTime(new Date())}`, margin, y);
  y += 18;

  // Divider
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 18;

  // Patient Information
  addSectionTitle("Patient Details");
  addWrappedText(
    `Name: ${rx.patient.name}   |   Age/Gender: ${rx.patient.age} yrs / ${rx.patient.gender}   |   Phone: ${rx.patient.phone}\nPrescription Date: ${formatDateTime(rx.created_at)}${rx.important ? "   |   [IMPORTANT RECORD]" : ""}`
  );

  // AI Summary
  addSectionTitle("AI Clinical Summary");
  addWrappedText(rx.ai_summary || "No summary provided.");

  // Medicines
  addSectionTitle("Prescribed Medicines");
  if (rx.medicines_json.length === 0) {
    addWrappedText("No medicines recorded.");
  } else {
    rx.medicines_json.forEach((med, idx) => {
      const parts = [
        `${idx + 1}. ${med.name}`,
        med.dosage ? `Dosage: ${med.dosage}` : null,
        med.frequency ? `Frequency: ${med.frequency}` : null,
      ]
        .filter(Boolean)
        .join("  —  ");
      addWrappedText(parts);
    });
  }

  // Corrected Text
  addSectionTitle("Corrected Prescription Text");
  addWrappedText(rx.corrected_text || "—");

  // Doctor Notes
  addSectionTitle("Doctor Notes");
  addWrappedText(rx.doctor_notes || "No additional doctor notes.");

  const safeName = rx.patient.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  doc.save(`prescription-${safeName || "patient"}-${rx.created_at.slice(0, 10)}.pdf`);
}
