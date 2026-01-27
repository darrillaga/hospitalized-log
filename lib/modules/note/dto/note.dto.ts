import { z } from "zod";
import { NoteType } from "@prisma/client";

// ==================== Input Schemas ====================

export const createNoteSchema = z.object({
  patientId: z.string({ error: "patientId is required" }).min(1, "patientId is required"),
  content: z.string().min(1, "content is required").max(10000),
  type: z.nativeEnum(NoteType).default("TEXT"),
  audioUrl: z.string().url().optional(),
});

export const updateNoteSchema = z.object({
  id: z.string().min(1),
  content: z.string().min(1).max(10000).optional(),
  type: z.nativeEnum(NoteType).optional(),
  audioUrl: z.string().url().nullable().optional(),
});

export const getNoteSchema = z.object({
  id: z.string().min(1),
});

export const deleteNoteSchema = z.object({
  id: z.string().min(1),
});

export const listNotesSchema = z.object({
  patientId: z.string({ error: "patientId is required" }).min(1, "patientId is required"),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const importWhatsAppChatSchema = z.object({
  patientId: z.string({ error: "patientId is required" }).min(1, "patientId is required"),
  fileContent: z.string().min(1, "fileContent is required").max(5_000_000),
});

// ==================== Input Types ====================

export type CreateNoteInput = z.infer<typeof createNoteSchema>;
export type UpdateNoteInput = z.infer<typeof updateNoteSchema>;
export type GetNoteInput = z.infer<typeof getNoteSchema>;
export type DeleteNoteInput = z.infer<typeof deleteNoteSchema>;
export type ListNotesInput = z.infer<typeof listNotesSchema>;
export type ImportWhatsAppChatInput = z.infer<typeof importWhatsAppChatSchema>;

// ==================== Output Types ====================

export interface NoteAuthor {
  id: string;
  name: string | null;
  image: string | null;
}

export interface NoteOutput {
  id: string;
  patientId: string;
  authorId: string;
  content: string;
  type: NoteType;
  audioUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
  author: NoteAuthor;
}

export interface ListNotesOutput {
  notes: NoteOutput[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface DeleteNoteOutput {
  success: boolean;
}

export interface ImportWhatsAppChatOutput {
  importBatchId: string;
  importedCount: number;
  duplicateCount: number;
  skippedSystemMessages: number;
  parseErrors: number;
}
