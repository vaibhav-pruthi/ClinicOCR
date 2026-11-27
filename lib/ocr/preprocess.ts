import sharp from "sharp";
import type { ImageQualityReport } from "@/types";

export interface PreprocessedImageResult {
  processedBuffer: Buffer;
  previewDataUrl: string;
  quality: ImageQualityReport;
}

/**
 * Analyzes image quality before OCR for blur, low lighting, cropping, or tilt.
 */
export async function analyzeImageQuality(
  inputBuffer: Buffer
): Promise<ImageQualityReport> {
  const image = sharp(inputBuffer);
  const [metadata, stats] = await Promise.all([image.metadata(), image.stats()]);

  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;
  const warnings: ImageQualityReport["warnings"] = [];
  let score = 100;

  // Check resolution / possible cropping
  if (width < 500 || height < 400) {
    score -= 25;
    warnings.push({
      type: "cropped",
      label: "Low Resolution / Cropped",
      detail: `Image is ${width}×${height}px. A full, higher-resolution photo improves handwriting recognition.`,
    });
  }

  // Check lighting & contrast from channel stats
  const primaryChannel = stats.channels[0];
  if (primaryChannel) {
    const meanBrightness = primaryChannel.mean;
    const stdDev = primaryChannel.stdev;

    if (meanBrightness < 75) {
      score -= 25;
      warnings.push({
        type: "low_lighting",
        label: "Low Lighting",
        detail: "The prescription photo appears dark. Try capturing in brighter, even lighting.",
      });
    }

    // Very low standard deviation or low entropy often indicates blur / flat contrast
    if (stdDev < 28 || stats.entropy < 4.5) {
      score -= 25;
      warnings.push({
        type: "blurry",
        label: "Possible Blur / Low Contrast",
        detail: "Text edges look soft or low-contrast. Hold the camera steady for sharper focus.",
      });
    }
  }

  // Check orientation / tilt heuristic
  if (metadata.orientation && metadata.orientation > 1) {
    score -= 10;
    warnings.push({
      type: "tilted",
      label: "Rotated / Tilted",
      detail: "Image had orientation metadata and will be auto-rotated before OCR.",
    });
  } else if (width > 0 && height > 0 && width > height * 1.8) {
    score -= 10;
    warnings.push({
      type: "tilted",
      label: "Wide / Possibly Tilted Framing",
      detail: "Prescription appears sideways or unusually wide. Ensure upright framing.",
    });
  }

  return {
    score: Math.max(10, score),
    warnings,
    width,
    height,
  };
}

/**
 * Preprocesses a prescription image for optimal Tesseract OCR accuracy:
 * auto-rotate, auto-resize, grayscale, contrast enhancement, noise reduction,
 * adaptive local contrast (CLAHE), and sharpening.
 */
export async function preprocessPrescriptionImage(
  inputBuffer: Buffer
): Promise<PreprocessedImageResult> {
  const quality = await analyzeImageQuality(inputBuffer);

  const targetWidth =
    quality.width > 0 && quality.width < 1200
      ? Math.min(1800, quality.width * 2)
      : 1800;

  const processedBuffer = await sharp(inputBuffer)
    .rotate()
    .resize({
      width: targetWidth,
      fit: "inside",
      withoutEnlargement: false,
    })
    .grayscale()
    .normalize()
    .median(3)
    .clahe({ width: 32, height: 32, maxSlope: 3 })
    .sharpen({ sigma: 1.2 })
    .png()
    .toBuffer();

  const previewDataUrl = `data:image/png;base64,${processedBuffer.toString("base64")}`;

  return {
    processedBuffer,
    previewDataUrl,
    quality,
  };
}
