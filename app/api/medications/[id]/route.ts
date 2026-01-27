import { NextRequest } from "next/server";
import { handleCommandWithParams } from "@/lib/modules/core/core.module";
import {
  getMedicationCommand,
  updateMedicationCommand,
  deleteMedicationCommand,
  getMedicationSchema,
  updateMedicationSchema,
  deleteMedicationSchema,
} from "@/lib/modules/medication/medication.module";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: getMedicationSchema,
    handler: getMedicationCommand,
  });
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: updateMedicationSchema,
    handler: updateMedicationCommand,
  });
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: deleteMedicationSchema,
    handler: deleteMedicationCommand,
  });
}
