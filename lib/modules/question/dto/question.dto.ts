import { z } from "zod";
import { QuestionPriority, QuestionStatus } from "@prisma/client";

export const createQuestionSchema = z.object({
  patientId: z.string({ error: "patientId is required" }).min(1, "patientId is required"),
  content: z.string().min(1),
  category: z.string().optional(),
  priority: z.nativeEnum(QuestionPriority).default("MEDIUM"),
});

export const updateQuestionSchema = z.object({
  id: z.string().min(1),
  content: z.string().min(1).optional(),
  category: z.string().optional(),
  priority: z.nativeEnum(QuestionPriority).optional(),
  status: z.nativeEnum(QuestionStatus).optional(),
  answer: z.string().optional(),
});

export const getQuestionSchema = z.object({
  id: z.string().min(1),
});

export const deleteQuestionSchema = z.object({
  id: z.string().min(1),
});

export const listQuestionsSchema = z.object({
  patientId: z.string({ error: "patientId is required" }).min(1, "patientId is required"),
  status: z.string().optional(),
});

export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
export type UpdateQuestionInput = z.infer<typeof updateQuestionSchema>;
export type GetQuestionInput = z.infer<typeof getQuestionSchema>;
export type DeleteQuestionInput = z.infer<typeof deleteQuestionSchema>;
export type ListQuestionsInput = z.infer<typeof listQuestionsSchema>;
