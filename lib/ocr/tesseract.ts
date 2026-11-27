import { createWorker } from "tesseract.js";
import type { OcrConfidenceLevel, OcrWordInfo } from "@/types";

export interface TesseractOcrOutput {
  raw_ocr: string;
  confidence_score: number;
  confidence_level: OcrConfidenceLevel;
  uncertain_words: string[];
  words: OcrWordInfo[];
}

export function classifyConfidence(score: number): OcrConfidenceLevel {
  if (score >= 80) return "Excellent";
  if (score >= 60) return "Good";
  return "Needs Review";
}

/**
 * Runs Tesseract OCR on a preprocessed image buffer and preserves the raw text
 * alongside word-level confidence scores.
 */
export async function runTesseractOcr(
  imageBuffer: Buffer
): Promise<TesseractOcrOutput> {
  const worker = await createWorker("eng");

  try {
    const { data } = await worker.recognize(imageBuffer);
    const raw_ocr = (data.text ?? "").trim();

    const words: OcrWordInfo[] = [];
    const dataWithWords = data as unknown as {
      words?: Array<{ text?: string; confidence?: number }>;
      confidence?: number;
    };

    if (Array.isArray(dataWithWords.words)) {
      for (const w of dataWithWords.words) {
        const text = (w.text ?? "").trim();
        if (text.length > 0) {
          words.push({
            text,
            confidence: Math.round(w.confidence ?? 0),
          });
        }
      }
    }

    const avgConfidence =
      words.length > 0
        ? Math.round(
            words.reduce((acc, w) => acc + w.confidence, 0) / words.length
          )
        : Math.round(dataWithWords.confidence ?? 0);

    const uncertainSet = new Set<string>();
    for (const w of words) {
      const cleaned = w.text.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, "");
      if (cleaned.length >= 2 && w.confidence < 65) {
        uncertainSet.add(cleaned);
      }
    }

    return {
      raw_ocr,
      confidence_score: avgConfidence,
      confidence_level: classifyConfidence(avgConfidence),
      uncertain_words: Array.from(uncertainSet).slice(0, 25),
      words,
    };
  } finally {
    await worker.terminate();
  }
}
