import { z } from "zod";

export const createMedicationSchema = z.object({
  patientId: z.string({ error: "patientId is required" }).min(1, "patientId is required"),
  name: z.string().min(1),
  dosage: z.string().min(1),
  frequency: z.string().min(1),
  startDate: z.string().datetime(),
  endDate: z.string().datetime().optional(),
  imageUrl: z.string().url().optional(),
});

export const updateMedicationSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).optional(),
  dosage: z.string().min(1).optional(),
  frequency: z.string().min(1).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().nullable().optional(),
  active: z.boolean().optional(),
  imageUrl: z.string().url().nullable().optional(),
});

export const analyzeMedicationImageSchema = z.object({
  patientId: z.string({ error: "patientId is required" }).min(1, "patientId is required"),
  imageUrl: z.string().url("Valid image URL is required"),
});

export const getMedicationSchema = z.object({
  id: z.string().min(1),
});

export const deleteMedicationSchema = z.object({
  id: z.string().min(1),
});

export const listMedicationsSchema = z.object({
  patientId: z.string({ error: "patientId is required" }).min(1, "patientId is required"),
  active: z.string().optional(),
});

// Medication log schemas
export const createMedicationLogSchema = z.object({
  id: z.string().min(1), // medication id from route params
  notes: z.string().optional(),
  administeredAt: z.string().datetime().optional(),
});

export const listMedicationLogsSchema = z.object({
  id: z.string().min(1), // medication id from route params
});

export type CreateMedicationInput = z.infer<typeof createMedicationSchema>;
export type UpdateMedicationInput = z.infer<typeof updateMedicationSchema>;
export type GetMedicationInput = z.infer<typeof getMedicationSchema>;
export type DeleteMedicationInput = z.infer<typeof deleteMedicationSchema>;
export type ListMedicationsInput = z.infer<typeof listMedicationsSchema>;
export type CreateMedicationLogInput = z.infer<typeof createMedicationLogSchema>;
export type ListMedicationLogsInput = z.infer<typeof listMedicationLogsSchema>;
export type AnalyzeMedicationImageInput = z.infer<typeof analyzeMedicationImageSchema>;
