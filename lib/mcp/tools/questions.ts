import { z } from "zod";
import { prisma } from "@/lib/db";
import { validatePatientAccess } from "@/lib/api-utils";
import { McpContext, McpToolResult, patientIdSchema, paginationSchema } from "../types";

// Input schemas
const listQuestionsSchema = patientIdSchema.merge(paginationSchema).extend({
  status: z
    .enum(["PENDING", "ASKED", "ANSWERED"])
    .optional()
    .describe("Filter by status"),
  priority: z
    .enum(["LOW", "MEDIUM", "HIGH"])
    .optional()
    .describe("Filter by priority"),
});

const addQuestionSchema = patientIdSchema.extend({
  content: z.string().min(1).max(2000).describe("The question content"),
  priority: z
    .enum(["LOW", "MEDIUM", "HIGH"])
    .default("MEDIUM")
    .describe("Question priority"),
  category: z.string().max(100).optional().describe("Optional category"),
});

const markQuestionAskedSchema = z.object({
  questionId: z.string().min(1).describe("The question ID"),
});

const recordAnswerSchema = z.object({
  questionId: z.string().min(1).describe("The question ID"),
  answer: z.string().min(1).max(5000).describe("The doctor's answer"),
});

// Handlers
export async function listQuestions(
  input: z.infer<typeof listQuestionsSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const access = await validatePatientAccess(context.userId, input.patientId);
  if (!access) {
    return { success: false, error: "Access denied" };
  }

  type WhereType = {
    patientId: string;
    status?: typeof input.status;
    priority?: typeof input.priority;
  };

  const where: WhereType = { patientId: input.patientId };
  if (input.status) where.status = input.status;
  if (input.priority) where.priority = input.priority;

  const [questions, total] = await Promise.all([
    prisma.question.findMany({
      where,
      include: {
        createdBy: {
          select: { name: true, email: true },
        },
        answeredBy: {
          select: { name: true, email: true },
        },
      },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
      take: input.limit,
      skip: input.offset,
    }),
    prisma.question.count({ where }),
  ]);

  return {
    success: true,
    data: {
      questions: questions.map((q) => ({
        id: q.id,
        content: q.content,
        category: q.category,
        priority: q.priority,
        status: q.status,
        answer: q.answer,
        answeredAt: q.answeredAt?.toISOString() ?? null,
        answeredBy: (q.answeredBy?.name || q.answeredBy?.email) ?? null,
        extractedByAI: q.extractedByAI,
        createdBy: q.createdBy.name || q.createdBy.email,
        createdAt: q.createdAt.toISOString(),
      })),
      total,
    },
  };
}

export async function addQuestion(
  input: z.infer<typeof addQuestionSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const access = await validatePatientAccess(context.userId, input.patientId, "CAREGIVER");
  if (!access) {
    return { success: false, error: "Access denied" };
  }

  const question = await prisma.question.create({
    data: {
      patientId: input.patientId,
      content: input.content,
      priority: input.priority,
      category: input.category,
      createdById: context.userId,
    },
  });

  return {
    success: true,
    data: {
      id: question.id,
      content: question.content,
      priority: question.priority,
      status: question.status,
    },
  };
}

export async function markQuestionAsked(
  input: z.infer<typeof markQuestionAskedSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const question = await prisma.question.findUnique({
    where: { id: input.questionId },
  });

  if (!question) {
    return { success: false, error: "Question not found" };
  }

  const access = await validatePatientAccess(context.userId, question.patientId, "CAREGIVER");
  if (!access) {
    return { success: false, error: "Access denied" };
  }

  const updated = await prisma.question.update({
    where: { id: input.questionId },
    data: { status: "ASKED" },
  });

  return {
    success: true,
    data: {
      id: updated.id,
      status: updated.status,
    },
  };
}

export async function recordAnswer(
  input: z.infer<typeof recordAnswerSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const question = await prisma.question.findUnique({
    where: { id: input.questionId },
  });

  if (!question) {
    return { success: false, error: "Question not found" };
  }

  const access = await validatePatientAccess(context.userId, question.patientId, "CAREGIVER");
  if (!access) {
    return { success: false, error: "Access denied" };
  }

  const updated = await prisma.question.update({
    where: { id: input.questionId },
    data: {
      status: "ANSWERED",
      answer: input.answer,
      answeredById: context.userId,
      answeredAt: new Date(),
    },
  });

  return {
    success: true,
    data: {
      id: updated.id,
      status: updated.status,
      answer: updated.answer,
      answeredAt: updated.answeredAt?.toISOString(),
    },
  };
}

// Tool definitions for MCP
export const questionTools = [
  {
    name: "list_questions",
    description:
      "List questions for doctors. Can filter by status (PENDING, ASKED, ANSWERED) and priority (LOW, MEDIUM, HIGH).",
    inputSchema: listQuestionsSchema,
    handler: listQuestions,
  },
  {
    name: "add_question",
    description:
      "Add a new question to ask the doctor. Set priority to indicate importance.",
    inputSchema: addQuestionSchema,
    handler: addQuestion,
  },
  {
    name: "mark_question_asked",
    description:
      "Mark a question as asked (status changes from PENDING to ASKED).",
    inputSchema: markQuestionAskedSchema,
    handler: markQuestionAsked,
  },
  {
    name: "record_answer",
    description:
      "Record the doctor's answer to a question. Status changes to ANSWERED.",
    inputSchema: recordAnswerSchema,
    handler: recordAnswer,
  },
];
