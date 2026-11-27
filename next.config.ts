import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  serverExternalPackages: ["sharp", "tesseract.js"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
