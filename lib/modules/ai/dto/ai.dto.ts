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

export const evaluateActionsSchema = z.object({
  patientId: z.string().min(1),
  message: z.string().min(1).max(2000),
  excludeTools: z.array(z.string()).optional(),
});

export const executeActionsSchema = z.object({
  patientId: z.string().min(1),
  actions: z.array(
    z.object({
      tool: z.string().min(1),
      input: z.record(z.string(), z.unknown()),
    })
  ),
});

export type AnswerQuestionInput = z.infer<typeof answerQuestionSchema>;
export type GenerateRecapInput = z.infer<typeof generateRecapSchema>;
export type ExtractQuestionsInput = z.infer<typeof extractQuestionsSchema>;
export type EvaluateActionsInput = z.infer<typeof evaluateActionsSchema>;
export type ExecuteActionsInput = z.infer<typeof executeActionsSchema>;
