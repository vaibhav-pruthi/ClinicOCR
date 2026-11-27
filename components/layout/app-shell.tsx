"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Upload,
  FileText,
  Stethoscope,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/utils/cn";

interface AppShellProps {
  children: React.ReactNode;
  databaseConfigured: boolean;
  geminiConfigured: boolean;
}

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/patients", label: "Patients", icon: Users },
  { href: "/upload", label: "Upload Rx", icon: Upload },
  { href: "/prescriptions", label: "Prescriptions", icon: FileText },
];

export function AppShell({
  children,
  databaseConfigured,
  geminiConfigured,
}: AppShellProps) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <Link href="/dashboard" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                <Stethoscope className="h-5 w-5" />
              </div>
              <div>
                <span className="text-lg font-bold tracking-tight text-foreground">
                  Clinic<span className="text-primary">OCR</span>
                </span>
                <span className="hidden sm:block text-[11px] leading-none text-muted-foreground">
                  Medical Document Intelligence
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-accent text-accent-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/upload"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
            >
              <Upload className="h-4 w-4" />
              <span className="hidden sm:inline">New Prescription</span>
              <span className="sm:hidden">Upload</span>
            </Link>
          </div>
        </div>

        {/* Mobile navigation */}
        <div className="flex md:hidden border-t px-2 py-1.5 gap-1 overflow-x-auto bg-card">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap",
                  active
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </header>

      {(!databaseConfigured || !geminiConfigured) && (
        <div className="border-b bg-amber-50/90 px-4 py-2 text-xs text-amber-900">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 sm:px-2 lg:px-4">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>Setup Notice:</strong>{" "}
              {!databaseConfigured &&
                "DATABASE_URL is not set — using local preview storage. "}
              {!geminiConfigured &&
                "GEMINI_API_KEY is not set — AI refinement will use structured OCR fallback until configured in .env.local."}
            </span>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
