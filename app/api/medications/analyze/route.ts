import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  analyzeMedicationImageCommand,
  analyzeMedicationImageSchema,
} from "@/lib/modules/medication/medication.module";

export async function POST(request: NextRequest) {
  return handleCommand(request, {
    schema: analyzeMedicationImageSchema,
    requiredRole: "CAREGIVER",
    handler: analyzeMedicationImageCommand,
  });
}
