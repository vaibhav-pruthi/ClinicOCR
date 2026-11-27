import { NextResponse } from "next/server";
import { storePrescriptionImage } from "@/lib/storage";
import { preprocessPrescriptionImage } from "@/lib/ocr/preprocess";
import { runTesseractOcr } from "@/lib/ocr/tesseract";
import { refineOcrWithGemini } from "@/lib/ocr/gemini";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png"]);

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload a prescription image (JPG, JPEG, or PNG)." },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.has(file.type.toLowerCase())) {
      return NextResponse.json(
        { error: "Unsupported file format. Only JPG, JPEG, and PNG are allowed." },
        { status: 400 }
      );
    }

    const inputBuffer = Buffer.from(await file.arrayBuffer());

    // 1. Store optimized original image & preprocess in parallel
    const [stored, preprocessed] = await Promise.all([
      storePrescriptionImage(inputBuffer, file.name),
      preprocessPrescriptionImage(inputBuffer),
    ]);

    // 2. Run Tesseract OCR on preprocessed image
    const ocr = await runTesseractOcr(preprocessed.processedBuffer);

    // 3. Refine raw OCR with Google Gemini Flash
    const gemini = await refineOcrWithGemini(ocr.raw_ocr);

    return NextResponse.json({
      image_url: stored.imageUrl,
      preprocessed_preview_url: preprocessed.previewDataUrl,
      quality: preprocessed.quality,
      ocr: {
        raw_ocr: ocr.raw_ocr,
        confidence_score: ocr.confidence_score,
        confidence_level: ocr.confidence_level,
        uncertain_words: ocr.uncertain_words,
      },
      ai: gemini.structured,
      used_ai_fallback: gemini.usedFallback,
      warning: gemini.warning ?? null,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Prescription analysis failed. Please try again.",
      },
      { status: 500 }
    );
  }
}
