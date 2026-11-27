import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import type { GeminiStructuredOutput } from "@/types";

const geminiOutputSchema = z.object({
  corrected_text: z.string().default(""),
  summary: z.string().default(""),
  medicines: z
    .array(
      z.object({
        name: z.string().default(""),
        dosage: z.string().default(""),
        frequency: z.string().default(""),
      })
    )
    .default([]),
  important_findings: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
});

const SYSTEM_PROMPT = `You are a medical document intelligence assistant helping doctors digitize handwritten prescriptions.
You will receive Raw OCR Output from Tesseract OCR.

Return ONLY valid JSON matching this exact schema:
{
  "corrected_text": "",
  "summary": "",
  "medicines": [
    {
      "name": "",
      "dosage": "",
      "frequency": ""
    }
  ],
  "important_findings": [],
  "tags": []
}

Strict Rules:
1. Never hallucinate missing information. If something is not present in the OCR text, leave it empty or omit it.
2. Preserve uncertain text rather than inventing facts.
3. Prefix unclear or ambiguous medicine names with "Possibly " (e.g., "Possibly Levolin").
4. Generate concise clinical tags (e.g., "Fever", "Cold", "Antibiotic", "Pain Relief", "Pediatric") only when supported by the text.
5. Return ONLY valid JSON with no markdown fences or extra commentary.`;

export interface GeminiRefinementResult {
  structured: GeminiStructuredOutput;
  usedFallback: boolean;
  warning?: string;
}

export async function refineOcrWithGemini(
  rawOcr: string
): Promise<GeminiRefinementResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!rawOcr.trim()) {
    return {
      structured: {
        corrected_text: "",
        summary: "No readable text was detected by OCR.",
        medicines: [],
        important_findings: [],
        tags: [],
      },
      usedFallback: true,
      warning: "OCR returned empty text.",
    };
  }

  if (!apiKey) {
    return {
      structured: {
        corrected_text: rawOcr,
        summary:
          "GEMINI_API_KEY is not configured. Showing raw OCR text for manual doctor review.",
        medicines: [],
        important_findings: [],
        tags: ["Needs Review"],
      },
      usedFallback: true,
      warning: "GEMINI_API_KEY not configured; using raw OCR fallback.",
    };
  }

  const configuredModel = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash";
  const modelCandidates = Array.from(
    new Set([
      configuredModel,
      "gemini-3.5-flash",
      "gemini-3.8-flash",
      "gemini-3-flash-preview",
      "gemini-3.1-flash-lite",
      "gemini-2.5-flash",
    ])
  );

  const ai = new GoogleGenAI({ apiKey });
  let lastError: unknown = null;

  for (const model of modelCandidates) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: `Raw OCR Output:\n"""\n${rawOcr}\n"""`,
        config: {
          systemInstruction: SYSTEM_PROMPT,
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      });

      const text = (response.text ?? "").trim();
      const cleaned = text
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

      const parsedJson = JSON.parse(cleaned);
      const validated = geminiOutputSchema.parse(parsedJson);

      return {
        structured: validated,
        usedFallback: false,
      };
    } catch (error) {
      lastError = error;
      console.warn(`Model ${model} failed, trying next available model:`, error instanceof Error ? error.message : error);
      // Wait briefly before falling back
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
  }

  return {
    structured: {
      corrected_text: rawOcr,
      summary:
        "AI refinement failed after fallback attempts. Raw OCR text is preserved below for manual review.",
      medicines: [],
      important_findings: [],
      tags: ["Needs Review"],
    },
    usedFallback: true,
    warning:
      lastError instanceof Error
        ? `Gemini error: ${lastError.message}`
        : "Gemini refinement failed.",
  };
}
