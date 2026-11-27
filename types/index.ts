export interface MedicineItem {
  name: string;
  dosage: string;
  frequency: string;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  phone: string;
  created_at: string;
}

export interface Prescription {
  id: string;
  patient_id: string;
  image_url: string;
  raw_ocr: string;
  corrected_text: string;
  ai_summary: string;
  medicines_json: MedicineItem[];
  important_findings: string[];
  doctor_notes: string;
  tags: string[];
  important: boolean;
  ocr_confidence: number | null;
  created_at: string;
}

export interface PrescriptionWithPatient extends Prescription {
  patient: Patient;
}

export interface GeminiStructuredOutput {
  corrected_text: string;
  summary: string;
  medicines: MedicineItem[];
  important_findings: string[];
  tags: string[];
}

export interface ImageQualityReport {
  score: number; // 0-100
  warnings: Array<{
    type: "blurry" | "low_lighting" | "cropped" | "tilted";
    label: string;
    detail: string;
  }>;
  width: number;
  height: number;
}

export type OcrConfidenceLevel = "Excellent" | "Good" | "Needs Review";

export interface OcrWordInfo {
  text: string;
  confidence: number;
}

export interface OcrAnalysisResult {
  raw_ocr: string;
  confidence_score: number;
  confidence_level: OcrConfidenceLevel;
  uncertain_words: string[];
  words: OcrWordInfo[];
  quality: ImageQualityReport;
  preprocessed_preview_url?: string;
}
