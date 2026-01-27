import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  listMedicationsCommand,
  createMedicationCommand,
  listMedicationsSchema,
  createMedicationSchema,
} from "@/lib/modules/medication/medication.module";

export async function GET(request: NextRequest) {
  return handleCommand(request, {
    schema: listMedicationsSchema,
    handler: listMedicationsCommand,
  });
}

export async function POST(request: NextRequest) {
  return handleCommand(request, {
    schema: createMedicationSchema,
    requiredRole: "CAREGIVER",
    handler: createMedicationCommand,
    successStatus: 201,
  });
}
