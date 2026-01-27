import { z } from "zod";
import { prisma } from "@/lib/db";
import { validatePatientAccess } from "@/lib/api-utils";
import { McpContext, McpToolResult, patientIdSchema, paginationSchema } from "../types";

// Input schemas
const listRoundsSchema = patientIdSchema.merge(paginationSchema).extend({
  type: z
    .enum(["past", "scheduled", "all"])
    .default("all")
    .describe("Filter by round type"),
});

const logRoundSchema = patientIdSchema.extend({
  doctorName: z.string().min(1).max(100).describe("Doctor's name"),
  specialty: z.string().max(100).optional().describe("Doctor's specialty"),
  notes: z.string().max(10000).describe("Notes from the round"),
  completedAt: z.string().datetime().describe("When the round was completed"),
});

const scheduleRoundSchema = patientIdSchema.extend({
  doctorName: z.string().min(1).max(100).describe("Doctor's name"),
  specialty: z.string().max(100).optional().describe("Doctor's specialty"),
  notes: z.string().max(10000).default("").describe("Notes about the scheduled round"),
  scheduledAt: z.string().datetime().describe("When the round is scheduled"),
});

const updateRoundSchema = z.object({
  roundId: z.string().min(1).describe("The round ID"),
  doctorName: z.string().min(1).max(100).optional(),
  specialty: z.string().max(100).optional(),
  notes: z.string().max(10000).optional(),
  scheduledAt: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
});

const cancelRoundSchema = z.object({
  roundId: z.string().min(1).describe("The round ID to cancel/delete"),
});

// Handlers
export async function listRounds(
  input: z.infer<typeof listRoundsSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const access = await validatePatientAccess(context.userId, input.patientId);
  if (!access) {
    return { success: false, error: "Access denied to this patient" };
  }

  const now = new Date();
  type WhereType = {
    patientId: string;
    OR?: Array<
      | { scheduledAt: { lte: Date }; completedAt: { not: null } }
      | { completedAt: { not: null } }
      | { scheduledAt: { gt: Date }; completedAt: null }
    >;
    completedAt?: { not: null } | null;
    scheduledAt?: { gt: Date };
  };

  const where: WhereType = { patientId: input.patientId };

  if (input.type === "past") {
    where.OR = [
      { scheduledAt: { lte: now }, completedAt: { not: null } },
      { completedAt: { not: null } },
    ];
  } else if (input.type === "scheduled") {
    where.scheduledAt = { gt: now };
    where.completedAt = null;
  }

  const [rounds, total] = await Promise.all([
    prisma.medicalRound.findMany({
      where,
      include: {
        createdBy: {
          select: { name: true, email: true },
        },
      },
      orderBy: [
        { scheduledAt: "desc" },
        { completedAt: "desc" },
        { createdAt: "desc" },
      ],
      take: input.limit,
      skip: input.offset,
    }),
    prisma.medicalRound.count({ where }),
  ]);

  return {
    success: true,
    data: {
      rounds: rounds.map((r) => ({
        id: r.id,
        doctorName: r.doctorName,
        specialty: r.specialty,
        notes: r.notes,
        scheduledAt: r.scheduledAt?.toISOString() ?? null,
        completedAt: r.completedAt?.toISOString() ?? null,
        createdBy: r.createdBy.name || r.createdBy.email,
        createdAt: r.createdAt.toISOString(),
      })),
      total,
      limit: input.limit,
      offset: input.offset,
    },
  };
}

export async function logRound(
  input: z.infer<typeof logRoundSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const access = await validatePatientAccess(context.userId, input.patientId, "CAREGIVER");
  if (!access) {
    return { success: false, error: "Access denied. Caregiver role required." };
  }

  const round = await prisma.medicalRound.create({
    data: {
      patientId: input.patientId,
      doctorName: input.doctorName,
      specialty: input.specialty,
      notes: input.notes,
      completedAt: new Date(input.completedAt),
      createdById: context.userId,
    },
  });

  return {
    success: true,
    data: {
      id: round.id,
      doctorName: round.doctorName,
      specialty: round.specialty,
      completedAt: round.completedAt?.toISOString(),
    },
  };
}

export async function scheduleRound(
  input: z.infer<typeof scheduleRoundSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const access = await validatePatientAccess(context.userId, input.patientId, "CAREGIVER");
  if (!access) {
    return { success: false, error: "Access denied. Caregiver role required." };
  }

  const round = await prisma.medicalRound.create({
    data: {
      patientId: input.patientId,
      doctorName: input.doctorName,
      specialty: input.specialty,
      notes: input.notes,
      scheduledAt: new Date(input.scheduledAt),
      createdById: context.userId,
    },
  });

  return {
    success: true,
    data: {
      id: round.id,
      doctorName: round.doctorName,
      specialty: round.specialty,
      scheduledAt: round.scheduledAt?.toISOString(),
    },
  };
}

export async function updateRound(
  input: z.infer<typeof updateRoundSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const round = await prisma.medicalRound.findUnique({
    where: { id: input.roundId },
  });

  if (!round) {
    return { success: false, error: "Round not found" };
  }

  const access = await validatePatientAccess(context.userId, round.patientId, "CAREGIVER");
  if (!access) {
    return { success: false, error: "Access denied. Caregiver role required." };
  }

  const updated = await prisma.medicalRound.update({
    where: { id: input.roundId },
    data: {
      doctorName: input.doctorName,
      specialty: input.specialty,
      notes: input.notes,
      scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : undefined,
      completedAt: input.completedAt ? new Date(input.completedAt) : undefined,
    },
  });

  return {
    success: true,
    data: {
      id: updated.id,
      doctorName: updated.doctorName,
      specialty: updated.specialty,
      scheduledAt: updated.scheduledAt?.toISOString() ?? null,
      completedAt: updated.completedAt?.toISOString() ?? null,
    },
  };
}

export async function cancelRound(
  input: z.infer<typeof cancelRoundSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const round = await prisma.medicalRound.findUnique({
    where: { id: input.roundId },
  });

  if (!round) {
    return { success: false, error: "Round not found" };
  }

  const access = await validatePatientAccess(context.userId, round.patientId, "CAREGIVER");
  if (!access) {
    return { success: false, error: "Access denied. Caregiver role required." };
  }

  await prisma.medicalRound.delete({ where: { id: input.roundId } });

  return {
    success: true,
    data: { deleted: true, roundId: input.roundId },
  };
}

// Tool definitions for MCP
export const roundTools = [
  {
    name: "list_rounds",
    description:
      "List medical rounds for a patient. Can filter by past, scheduled, or all rounds.",
    inputSchema: listRoundsSchema,
    handler: listRounds,
  },
  {
    name: "log_round",
    description:
      "Log a past medical round that has already occurred. Include doctor info and notes from the visit.",
    inputSchema: logRoundSchema,
    handler: logRound,
  },
  {
    name: "schedule_round",
    description:
      "Schedule a future medical round. Include expected doctor info and any notes.",
    inputSchema: scheduleRoundSchema,
    handler: scheduleRound,
  },
  {
    name: "update_round",
    description:
      "Update an existing medical round. Can update doctor info, notes, or mark as completed.",
    inputSchema: updateRoundSchema,
    handler: updateRound,
  },
  {
    name: "cancel_round",
    description: "Cancel/delete a scheduled medical round.",
    inputSchema: cancelRoundSchema,
    handler: cancelRound,
  },
];
