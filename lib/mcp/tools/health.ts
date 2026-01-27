import { z } from "zod";
import { prisma } from "@/lib/db";
import { validatePatientAccess } from "@/lib/api-utils";
import { McpContext, McpToolResult, patientIdSchema, paginationSchema } from "../types";

// ============== Medications ==============

const listMedicationsSchema = patientIdSchema.extend({
  activeOnly: z.boolean().default(true).describe("Only show active medications"),
});

const addMedicationSchema = patientIdSchema.extend({
  name: z.string().min(1).max(200).describe("Medication name"),
  dosage: z.string().min(1).max(100).describe("Dosage (e.g., '500mg')"),
  frequency: z.string().min(1).max(100).describe("Frequency (e.g., 'every 8 hours')"),
  startDate: z.string().datetime().describe("Start date"),
  endDate: z.string().datetime().optional().describe("End date (optional)"),
});

const logMedicationGivenSchema = z.object({
  medicationId: z.string().min(1).describe("The medication ID"),
  notes: z.string().max(500).optional().describe("Optional notes"),
  administeredAt: z.string().datetime().optional().describe("When administered (defaults to now)"),
});

export async function listMedications(
  input: z.infer<typeof listMedicationsSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const access = await validatePatientAccess(context.userId, input.patientId);
  if (!access) {
    return { success: false, error: "Access denied" };
  }

  const medications = await prisma.medication.findMany({
    where: {
      patientId: input.patientId,
      ...(input.activeOnly ? { active: true } : {}),
    },
    include: {
      logs: {
        orderBy: { administeredAt: "desc" },
        take: 1,
      },
    },
    orderBy: { name: "asc" },
  });

  return {
    success: true,
    data: medications.map((m) => ({
      id: m.id,
      name: m.name,
      dosage: m.dosage,
      frequency: m.frequency,
      startDate: m.startDate.toISOString(),
      endDate: m.endDate?.toISOString() ?? null,
      active: m.active,
      lastAdministered: m.logs[0]?.administeredAt.toISOString() ?? null,
    })),
  };
}

export async function addMedication(
  input: z.infer<typeof addMedicationSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const access = await validatePatientAccess(context.userId, input.patientId, "CAREGIVER");
  if (!access) {
    return { success: false, error: "Access denied" };
  }

  const medication = await prisma.medication.create({
    data: {
      patientId: input.patientId,
      name: input.name,
      dosage: input.dosage,
      frequency: input.frequency,
      startDate: new Date(input.startDate),
      endDate: input.endDate ? new Date(input.endDate) : null,
    },
  });

  return {
    success: true,
    data: {
      id: medication.id,
      name: medication.name,
      dosage: medication.dosage,
      frequency: medication.frequency,
    },
  };
}

export async function logMedicationGiven(
  input: z.infer<typeof logMedicationGivenSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const medication = await prisma.medication.findUnique({
    where: { id: input.medicationId },
  });

  if (!medication) {
    return { success: false, error: "Medication not found" };
  }

  const access = await validatePatientAccess(context.userId, medication.patientId, "CAREGIVER");
  if (!access) {
    return { success: false, error: "Access denied" };
  }

  const log = await prisma.medicationLog.create({
    data: {
      medicationId: input.medicationId,
      administeredBy: context.userId,
      administeredAt: input.administeredAt ? new Date(input.administeredAt) : new Date(),
      notes: input.notes,
    },
  });

  return {
    success: true,
    data: {
      id: log.id,
      medicationId: log.medicationId,
      administeredAt: log.administeredAt.toISOString(),
    },
  };
}

// ============== Vital Signs ==============

const recordVitalSignSchema = patientIdSchema.extend({
  type: z
    .enum(["BLOOD_PRESSURE", "TEMPERATURE", "OXYGEN", "HEART_RATE", "PAIN_LEVEL"])
    .describe("Type of vital sign"),
  value: z.string().min(1).max(50).describe("The measured value"),
  unit: z.string().max(20).describe("Unit of measurement"),
  notes: z.string().max(500).optional().describe("Optional notes"),
});

const listVitalsSchema = patientIdSchema.merge(paginationSchema).extend({
  type: z
    .enum(["BLOOD_PRESSURE", "TEMPERATURE", "OXYGEN", "HEART_RATE", "PAIN_LEVEL"])
    .optional()
    .describe("Filter by vital sign type"),
});

export async function recordVitalSign(
  input: z.infer<typeof recordVitalSignSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const access = await validatePatientAccess(context.userId, input.patientId, "CAREGIVER");
  if (!access) {
    return { success: false, error: "Access denied" };
  }

  const vital = await prisma.vitalSign.create({
    data: {
      patientId: input.patientId,
      type: input.type,
      value: input.value,
      unit: input.unit,
      notes: input.notes,
      recordedBy: context.userId,
    },
  });

  return {
    success: true,
    data: {
      id: vital.id,
      type: vital.type,
      value: vital.value,
      unit: vital.unit,
      recordedAt: vital.recordedAt.toISOString(),
    },
  };
}

export async function listVitals(
  input: z.infer<typeof listVitalsSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const access = await validatePatientAccess(context.userId, input.patientId);
  if (!access) {
    return { success: false, error: "Access denied" };
  }

  const where: { patientId: string; type?: typeof input.type } = {
    patientId: input.patientId,
  };
  if (input.type) where.type = input.type;

  const [vitals, total] = await Promise.all([
    prisma.vitalSign.findMany({
      where,
      orderBy: { recordedAt: "desc" },
      take: input.limit,
      skip: input.offset,
    }),
    prisma.vitalSign.count({ where }),
  ]);

  return {
    success: true,
    data: {
      vitals: vitals.map((v) => ({
        id: v.id,
        type: v.type,
        value: v.value,
        unit: v.unit,
        notes: v.notes,
        recordedAt: v.recordedAt.toISOString(),
      })),
      total,
    },
  };
}

// ============== Visitors ==============

const logVisitorSchema = patientIdSchema.extend({
  name: z.string().min(1).max(100).describe("Visitor's name"),
  relationship: z.string().max(50).optional().describe("Relationship to patient"),
  visitedAt: z.string().datetime().optional().describe("Arrival time (defaults to now)"),
  notes: z.string().max(500).optional().describe("Optional notes"),
});

const markVisitorLeftSchema = z.object({
  visitorId: z.string().min(1).describe("The visitor log ID"),
  leftAt: z.string().datetime().optional().describe("Departure time (defaults to now)"),
});

export async function logVisitor(
  input: z.infer<typeof logVisitorSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const access = await validatePatientAccess(context.userId, input.patientId, "CAREGIVER");
  if (!access) {
    return { success: false, error: "Access denied" };
  }

  const visitor = await prisma.visitor.create({
    data: {
      patientId: input.patientId,
      name: input.name,
      relationship: input.relationship,
      visitedAt: input.visitedAt ? new Date(input.visitedAt) : new Date(),
      notes: input.notes,
      loggedBy: context.userId,
    },
  });

  return {
    success: true,
    data: {
      id: visitor.id,
      name: visitor.name,
      relationship: visitor.relationship,
      visitedAt: visitor.visitedAt.toISOString(),
    },
  };
}

export async function markVisitorLeft(
  input: z.infer<typeof markVisitorLeftSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const visitor = await prisma.visitor.findUnique({
    where: { id: input.visitorId },
  });

  if (!visitor) {
    return { success: false, error: "Visitor record not found" };
  }

  const access = await validatePatientAccess(context.userId, visitor.patientId, "CAREGIVER");
  if (!access) {
    return { success: false, error: "Access denied" };
  }

  const updated = await prisma.visitor.update({
    where: { id: input.visitorId },
    data: {
      leftAt: input.leftAt ? new Date(input.leftAt) : new Date(),
    },
  });

  return {
    success: true,
    data: {
      id: updated.id,
      name: updated.name,
      leftAt: updated.leftAt?.toISOString(),
    },
  };
}

// Tool definitions for MCP
export const healthTools = [
  // Medications
  {
    name: "list_medications",
    description: "List medications for a patient. Can filter to show only active medications.",
    inputSchema: listMedicationsSchema,
    handler: listMedications,
  },
  {
    name: "add_medication",
    description: "Add a new medication to the patient's treatment plan.",
    inputSchema: addMedicationSchema,
    handler: addMedication,
  },
  {
    name: "log_medication_given",
    description: "Log that a medication was administered to the patient.",
    inputSchema: logMedicationGivenSchema,
    handler: logMedicationGiven,
  },
  // Vital Signs
  {
    name: "record_vital_sign",
    description:
      "Record a vital sign measurement. Types: BLOOD_PRESSURE, TEMPERATURE, OXYGEN, HEART_RATE, PAIN_LEVEL",
    inputSchema: recordVitalSignSchema,
    handler: recordVitalSign,
  },
  {
    name: "list_vitals",
    description: "List vital sign measurements for a patient. Can filter by type.",
    inputSchema: listVitalsSchema,
    handler: listVitals,
  },
  // Visitors
  {
    name: "log_visitor",
    description: "Log a visitor arrival at the patient's room.",
    inputSchema: logVisitorSchema,
    handler: logVisitor,
  },
  {
    name: "mark_visitor_left",
    description: "Mark that a visitor has left the patient's room.",
    inputSchema: markVisitorLeftSchema,
    handler: markVisitorLeft,
  },
];
