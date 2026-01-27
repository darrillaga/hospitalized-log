import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  listVitalsCommand,
  createVitalCommand,
  listVitalsSchema,
  createVitalSchema,
} from "@/lib/modules/vital/vital.module";

export async function GET(request: NextRequest) {
  return handleCommand(request, {
    schema: listVitalsSchema,
    handler: listVitalsCommand,
  });
}

export async function POST(request: NextRequest) {
  return handleCommand(request, {
    schema: createVitalSchema,
    requiredRole: "CAREGIVER",
    handler: createVitalCommand,
    successStatus: 201,
  });
}
