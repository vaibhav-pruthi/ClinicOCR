import type { Metadata } from "next";
import { Toaster } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { getSystemStatus } from "@/lib/data";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClinicOCR — Medical Document Intelligence",
  description:
    "AI-powered prescription digitization platform for small clinics using Tesseract OCR and Google Gemini Flash.",
};

export const dynamic = "force-dynamic";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const status = getSystemStatus();

  return (
    <html lang="en">
      <body className="font-sans">
        <AppShell
          databaseConfigured={status.databaseConfigured}
          geminiConfigured={status.geminiConfigured}
        >
          {children}
        </AppShell>
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
