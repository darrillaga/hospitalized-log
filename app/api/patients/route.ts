import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  listPatientsCommand,
  createPatientCommand,
  listPatientsSchema,
  createPatientSchema,
} from "@/lib/modules/patient/patient.module";

export async function GET(request: NextRequest) {
  return handleCommand(request, {
    schema: listPatientsSchema,
    handler: listPatientsCommand,
  });
}

export async function POST(request: NextRequest) {
  return handleCommand(request, {
    schema: createPatientSchema,
    handler: createPatientCommand,
    successStatus: 201,
  });
}
