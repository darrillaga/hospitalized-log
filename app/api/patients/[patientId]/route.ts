import { NextRequest } from "next/server";
import { handleCommandWithParams } from "@/lib/modules/core/core.module";
import {
  getPatientCommand,
  updatePatientCommand,
  deletePatientCommand,
  getPatientSchema,
  updatePatientSchema,
  deletePatientSchema,
} from "@/lib/modules/patient/patient.module";

interface RouteParams {
  params: Promise<{ patientId: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: getPatientSchema,
    handler: getPatientCommand,
  });
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: updatePatientSchema,
    requiredRole: "CAREGIVER",
    handler: updatePatientCommand,
  });
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: deletePatientSchema,
    requiredRole: "OWNER",
    handler: deletePatientCommand,
  });
}
