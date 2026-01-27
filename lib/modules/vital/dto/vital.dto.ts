import { z } from "zod";
import { VitalSignType } from "@prisma/client";

export const createVitalSchema = z.object({
  patientId: z.string({ error: "patientId is required" }).min(1, "patientId is required"),
  type: z.nativeEnum(VitalSignType),
  value: z.string().min(1),
  unit: z.string().min(1),
  notes: z.string().optional(),
  recordedAt: z.string().datetime().optional(),
});

export const listVitalsSchema = z.object({
  patientId: z.string({ error: "patientId is required" }).min(1, "patientId is required"),
  type: z.string().optional(),
  limit: z.coerce.number().int().positive().max(200).default(50),
});

export type CreateVitalInput = z.infer<typeof createVitalSchema>;
export type ListVitalsInput = z.infer<typeof listVitalsSchema>;
