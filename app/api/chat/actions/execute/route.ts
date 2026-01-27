import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  executeActionsCommand,
  executeActionsSchema,
} from "@/lib/modules/ai/ai.module";

export async function POST(request: NextRequest) {
  return handleCommand(request, {
    schema: executeActionsSchema,
    handler: executeActionsCommand,
    requiredRole: "CAREGIVER",
  });
}
