import {
  pgTable,
  uuid,
  text,
  integer,
  json,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";
import type { MedicineItem } from "@/types";

export const patients = pgTable("patients", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  age: integer("age").notNull(),
  gender: text("gender").notNull(),
  phone: text("phone").notNull(),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const prescriptions = pgTable("prescriptions", {
  id: uuid("id").defaultRandom().primaryKey(),
  patient_id: uuid("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  image_url: text("image_url").notNull(),
  raw_ocr: text("raw_ocr").notNull(),
  corrected_text: text("corrected_text").notNull(),
  ai_summary: text("ai_summary").notNull(),
  medicines_json: json("medicines_json").$type<MedicineItem[]>().default([]).notNull(),
  important_findings: json("important_findings").$type<string[]>().default([]).notNull(),
  doctor_notes: text("doctor_notes").default("").notNull(),
  tags: json("tags").$type<string[]>().default([]).notNull(),
  important: boolean("important").default(false).notNull(),
  ocr_confidence: integer("ocr_confidence"),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export type PatientRow = typeof patients.$inferSelect;
export type NewPatientRow = typeof patients.$inferInsert;
export type PrescriptionRow = typeof prescriptions.$inferSelect;
export type NewPrescriptionRow = typeof prescriptions.$inferInsert;
