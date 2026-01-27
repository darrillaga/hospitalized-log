import { z } from "zod";

// Patient schemas
export const createPatientSchema = z.object({
  name: z.string().min(1),
  roomNumber: z.string().optional(),
  floor: z.string().optional(),
  hospital: z.string().min(1),
  admissionDate: z.string().datetime(),
});

export const updatePatientSchema = z.object({
  patientId: z.string().min(1),
  name: z.string().min(1).optional(),
  roomNumber: z.string().optional().nullable(),
  floor: z.string().optional().nullable(),
  hospital: z.string().min(1).optional(),
  admissionDate: z.string().datetime().optional(),
  isPrimary: z.boolean().optional(),
});

export const getPatientSchema = z.object({
  patientId: z.string().min(1),
});

export const deletePatientSchema = z.object({
  patientId: z.string().min(1),
});

// Legacy schemas (for /api/patient)
export const getPrimaryPatientSchema = z.object({});

export const updatePrimaryPatientSchema = z.object({
  name: z.string().min(1).optional(),
  roomNumber: z.string().optional(),
  floor: z.string().optional(),
  hospital: z.string().min(1).optional(),
  admissionDate: z.string().datetime().optional(),
});

export const listPatientsSchema = z.object({});

// Emergency contact schemas
export const createContactSchema = z.object({
  patientId: z.string().min(1),
  name: z.string().min(1),
  phone: z.string().min(1),
  relationship: z.string().optional(),
});

export const deleteContactSchema = z.object({
  id: z.string().min(1),
});

export type CreatePatientInput = z.infer<typeof createPatientSchema>;
export type UpdatePatientInput = z.infer<typeof updatePatientSchema>;
export type GetPatientInput = z.infer<typeof getPatientSchema>;
export type DeletePatientInput = z.infer<typeof deletePatientSchema>;
export type GetPrimaryPatientInput = z.infer<typeof getPrimaryPatientSchema>;
export type UpdatePrimaryPatientInput = z.infer<typeof updatePrimaryPatientSchema>;
export type ListPatientsInput = z.infer<typeof listPatientsSchema>;
export type CreateContactInput = z.infer<typeof createContactSchema>;
export type DeleteContactInput = z.infer<typeof deleteContactSchema>;
