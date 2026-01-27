import { z } from "zod";

export const createRoundSchema = z.object({
  patientId: z.string({ error: "patientId is required" }).min(1, "patientId is required"),
  doctorName: z.string().min(1),
  specialty: z.string().optional(),
  notes: z.string().min(1),
  scheduledAt: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
});

export const updateRoundSchema = z.object({
  id: z.string().min(1),
  doctorName: z.string().min(1).optional(),
  specialty: z.string().optional(),
  notes: z.string().min(1).optional(),
  scheduledAt: z.string().datetime().nullable().optional(),
  completedAt: z.string().datetime().nullable().optional(),
});

export const getRoundSchema = z.object({
  id: z.string().min(1),
});

export const deleteRoundSchema = z.object({
  id: z.string().min(1),
});

export const listRoundsSchema = z.object({
  patientId: z.string({ error: "patientId is required" }).min(1, "patientId is required"),
  type: z.string().optional(), // "past" | "scheduled" | "all"
});

export type CreateRoundInput = z.infer<typeof createRoundSchema>;
export type UpdateRoundInput = z.infer<typeof updateRoundSchema>;
export type GetRoundInput = z.infer<typeof getRoundSchema>;
export type DeleteRoundInput = z.infer<typeof deleteRoundSchema>;
export type ListRoundsInput = z.infer<typeof listRoundsSchema>;
