import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  extractQuestionsCommand,
  extractQuestionsSchema,
} from "@/lib/modules/ai/ai.module";

export async function POST(request: NextRequest) {
  return handleCommand(request, {
    schema: extractQuestionsSchema,
    handler: extractQuestionsCommand,
  });
}
