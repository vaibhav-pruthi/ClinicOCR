import sharp from "sharp";
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";

export interface StoredImageResult {
  imageUrl: string;
  storageType: "data_url" | "local_file";
}

/**
 * Optimizes an uploaded prescription image and stores it using either
 * an optimized WebP/JPEG data URL (ideal for serverless/Neon) or local file
 * under public/uploads when CLINICOCR_STORAGE=local is set.
 */
export async function storePrescriptionImage(
  inputBuffer: Buffer,
  _originalFilename: string
): Promise<StoredImageResult> {
  // Optimize image for storage & display while keeping prescription legibility
  const optimizedBuffer = await sharp(inputBuffer)
    .rotate()
    .resize({
      width: 1600,
      height: 1600,
      fit: "inside",
      withoutEnlargement: true,
    })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();

  if (process.env.CLINICOCR_STORAGE === "local") {
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });
    const filename = `rx-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.jpg`;
    await fs.writeFile(path.join(uploadsDir, filename), optimizedBuffer);
    return {
      imageUrl: `/uploads/${filename}`,
      storageType: "local_file",
    };
  }

  const base64 = optimizedBuffer.toString("base64");
  return {
    imageUrl: `data:image/jpeg;base64,${base64}`,
    storageType: "data_url",
  };
}
