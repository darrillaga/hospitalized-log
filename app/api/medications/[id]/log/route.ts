import { NextRequest } from "next/server";
import { handleCommandWithParams } from "@/lib/modules/core/core.module";
import {
  listMedicationLogsCommand,
  createMedicationLogCommand,
  listMedicationLogsSchema,
  createMedicationLogSchema,
} from "@/lib/modules/medication/medication.module";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: listMedicationLogsSchema,
    handler: listMedicationLogsCommand,
  });
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: createMedicationLogSchema,
    handler: createMedicationLogCommand,
    successStatus: 201,
  });
}
