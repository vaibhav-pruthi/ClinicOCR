"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Upload, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PatientFormDialog } from "@/components/forms/patient-form-dialog";

export function DashboardActions() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5">
        <Button variant="outline" onClick={() => setOpen(true)}>
          <UserPlus className="h-4 w-4" />
          Add Patient
        </Button>
        <Button asChild>
          <Link href="/upload">
            <Upload className="h-4 w-4" />
            Quick Upload
          </Link>
        </Button>
      </div>

      <PatientFormDialog
        open={open}
        onOpenChange={setOpen}
        onSuccess={() => router.refresh()}
      />
    </>
  );
}
