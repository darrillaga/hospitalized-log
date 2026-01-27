import { z } from "zod";

export const answerQuestionSchema = z.object({
  patientId: z.string().min(1),
  question: z.string().min(1).max(1000),
});

export const generateRecapSchema = z.object({
  patientId: z.string().min(1),
  date: z.string().optional(),
});

export const extractQuestionsSchema = z.object({
  patientId: z.string().min(1),
});

export type AnswerQuestionInput = z.infer<typeof answerQuestionSchema>;
export type GenerateRecapInput = z.infer<typeof generateRecapSchema>;
export type ExtractQuestionsInput = z.infer<typeof extractQuestionsSchema>;
