import { z } from "zod";

export interface McpContext {
  userId: string;
  patientId?: string;
}

export interface McpToolResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

// Tool input schemas
export const patientIdSchema = z.object({
  patientId: z.string().min(1).describe("The patient ID"),
});

export const paginationSchema = z.object({
  limit: z.number().min(1).max(100).default(20).describe("Number of items to return"),
  offset: z.number().min(0).default(0).describe("Number of items to skip"),
});

export const dateRangeSchema = z.object({
  startDate: z.string().datetime().optional().describe("Start date (ISO 8601)"),
  endDate: z.string().datetime().optional().describe("End date (ISO 8601)"),
});
