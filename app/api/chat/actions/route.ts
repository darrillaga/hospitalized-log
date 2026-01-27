import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  evaluateActionsCommand,
  evaluateActionsSchema,
} from "@/lib/modules/ai/ai.module";

export async function POST(request: NextRequest) {
  return handleCommand(request, {
    schema: evaluateActionsSchema,
    handler: evaluateActionsCommand,
  });
}
