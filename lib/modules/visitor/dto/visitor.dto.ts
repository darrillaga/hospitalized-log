import { z } from "zod";

export const createVisitorSchema = z.object({
  patientId: z.string({ error: "patientId is required" }).min(1, "patientId is required"),
  name: z.string().min(1),
  relationship: z.string().optional(),
  visitedAt: z.string().datetime().optional(),
  notes: z.string().optional(),
});

export const updateVisitorSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).optional(),
  relationship: z.string().optional(),
  leftAt: z.string().datetime().nullable().optional(),
  notes: z.string().optional(),
});

export const deleteVisitorSchema = z.object({
  id: z.string().min(1),
});

export const listVisitorsSchema = z.object({
  patientId: z.string({ error: "patientId is required" }).min(1, "patientId is required"),
  limit: z.coerce.number().int().positive().max(200).default(50),
});

export type CreateVisitorInput = z.infer<typeof createVisitorSchema>;
export type UpdateVisitorInput = z.infer<typeof updateVisitorSchema>;
export type DeleteVisitorInput = z.infer<typeof deleteVisitorSchema>;
export type ListVisitorsInput = z.infer<typeof listVisitorsSchema>;
