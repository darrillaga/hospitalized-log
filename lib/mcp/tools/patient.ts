import { z } from "zod";
import { prisma } from "@/lib/db";
import { validatePatientAccess } from "@/lib/api-utils";
import { McpContext, McpToolResult, patientIdSchema } from "../types";

// Input schemas
const getPatientInfoSchema = patientIdSchema;

const updatePatientInfoSchema = patientIdSchema.extend({
  name: z.string().min(1).max(100).optional(),
  roomNumber: z.string().max(20).optional(),
  floor: z.string().max(10).optional(),
  hospital: z.string().min(1).max(200).optional(),
});

// Handlers
export async function getPatientInfo(
  input: z.infer<typeof getPatientInfoSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const access = await validatePatientAccess(context.userId, input.patientId);
  if (!access) {
    return { success: false, error: "Access denied to this patient" };
  }

  const patient = await prisma.patient.findUnique({
    where: { id: input.patientId },
    include: {
      emergencyContacts: true,
    },
  });

  if (!patient) {
    return { success: false, error: "Patient not found" };
  }

  const daysHospitalized = Math.floor(
    (Date.now() - patient.admissionDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  return {
    success: true,
    data: {
      id: patient.id,
      name: patient.name,
      roomNumber: patient.roomNumber,
      floor: patient.floor,
      hospital: patient.hospital,
      admissionDate: patient.admissionDate.toISOString(),
      daysHospitalized,
      emergencyContacts: patient.emergencyContacts.map((c) => ({
        id: c.id,
        name: c.name,
        phone: c.phone,
        relationship: c.relationship,
      })),
    },
  };
}

export async function updatePatientInfo(
  input: z.infer<typeof updatePatientInfoSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const access = await validatePatientAccess(context.userId, input.patientId, "CAREGIVER");
  if (!access) {
    return { success: false, error: "Access denied. Caregiver role required." };
  }

  const patient = await prisma.patient.update({
    where: { id: input.patientId },
    data: {
      name: input.name,
      roomNumber: input.roomNumber,
      floor: input.floor,
      hospital: input.hospital,
    },
  });

  return {
    success: true,
    data: {
      id: patient.id,
      name: patient.name,
      roomNumber: patient.roomNumber,
      floor: patient.floor,
      hospital: patient.hospital,
    },
  };
}

// Tool definitions for MCP
export const patientTools = [
  {
    name: "get_patient_info",
    description:
      "Get information about a patient including name, room, hospital, admission date, days hospitalized, and emergency contacts.",
    inputSchema: getPatientInfoSchema,
    handler: getPatientInfo,
  },
  {
    name: "update_patient_info",
    description:
      "Update patient information such as name, room number, floor, or hospital.",
    inputSchema: updatePatientInfoSchema,
    handler: updatePatientInfo,
  },
];
