import { NextResponse } from "next/server";
import { analyzeImageQuality } from "@/lib/ocr/preprocess";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No image file provided" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const quality = await analyzeImageQuality(buffer);
    return NextResponse.json({ quality });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to inspect image quality",
      },
      { status: 500 }
    );
  }
}
