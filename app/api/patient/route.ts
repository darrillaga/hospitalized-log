import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  getPrimaryPatientCommand,
  createPatientCommand,
  updatePrimaryPatientCommand,
  getPrimaryPatientSchema,
  createPatientSchema,
  updatePrimaryPatientSchema,
} from "@/lib/modules/patient/patient.module";

export async function GET(request: NextRequest) {
  return handleCommand(request, {
    schema: getPrimaryPatientSchema,
    handler: getPrimaryPatientCommand,
  });
}

export async function POST(request: NextRequest) {
  return handleCommand(request, {
    schema: createPatientSchema,
    handler: createPatientCommand,
    successStatus: 201,
  });
}

export async function PUT(request: NextRequest) {
  return handleCommand(request, {
    schema: updatePrimaryPatientSchema,
    handler: updatePrimaryPatientCommand,
  });
}
