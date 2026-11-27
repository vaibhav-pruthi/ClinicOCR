"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import {
  createPatientAction,
  updatePatientAction,
} from "@/actions/patients";
import type { Patient } from "@/types";

const formSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  age: z.coerce.number().int().min(1, "Enter patient age").max(130, "Invalid age"),
  gender: z.enum(["Male", "Female", "Other"], {
    errorMap: () => ({ message: "Please select a gender" }),
  }),
  phone: z.string().trim().min(7, "Enter a valid phone number").max(20),
});

type FormValues = z.infer<typeof formSchema>;

interface PatientFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient?: Patient | null;
  onSuccess?: (patient: Patient) => void;
}

export function PatientFormDialog({
  open,
  onOpenChange,
  patient,
  onSuccess,
}: PatientFormDialogProps) {
  const isEditing = Boolean(patient);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: patient?.name ?? "",
      age: patient?.age ?? ("" as unknown as number),
      gender: (patient?.gender as "Male" | "Female" | "Other") ?? ("" as unknown as "Male"),
      phone: patient?.phone ?? "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: patient?.name ?? "",
        age: patient?.age ?? ("" as unknown as number),
        gender: (patient?.gender as "Male" | "Female" | "Other") ?? ("" as unknown as "Male"),
        phone: patient?.phone ?? "",
      });
    }
  }, [open, patient, reset]);

  const onSubmit = async (values: FormValues) => {
    const res = isEditing && patient
      ? await updatePatientAction(patient.id, values)
      : await createPatientAction(values);

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success(isEditing ? "Patient updated" : "Patient added");
    onOpenChange(false);
    onSuccess?.(res.patient);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Patient" : "Add New Patient"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the patient's profile details."
              : "Register a patient to organize their digitized prescriptions."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="patient-name">Full Name</Label>
            <Input
              id="patient-name"
              placeholder="e.g. Aarav Sharma"
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="patient-age">Age</Label>
              <Input
                id="patient-age"
                type="number"
                min={1}
                max={130}
                placeholder="e.g. 25"
                {...register("age")}
              />
              {errors.age && (
                <p className="text-xs text-destructive">{errors.age.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="patient-gender">Gender</Label>
              <NativeSelect id="patient-gender" {...register("gender")}>
                <option value="" disabled>Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </NativeSelect>
              {errors.gender && (
                <p className="text-xs text-destructive">{errors.gender.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="patient-phone">Phone Number</Label>
            <Input
              id="patient-phone"
              placeholder="e.g. +91 98765 43210"
              {...register("phone")}
            />
            {errors.phone && (
              <p className="text-xs text-destructive">{errors.phone.message}</p>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Add Patient"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
