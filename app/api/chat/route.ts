import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  answerQuestionCommand,
  answerQuestionSchema,
  evaluateActionsCommand,
} from "@/lib/modules/ai/ai.module";
import { classifyIntent } from "@/lib/modules/ai/ai.module";
import { hasFeature } from "@/lib/feature-flags";
import { ForbiddenError } from "@/lib/modules/core/errors";
import { AnswerQuestionInput } from "@/lib/modules/ai/dto/ai.dto";
import { CommandContext } from "@/lib/modules/core/types/context";

async function chatHandler(input: AnswerQuestionInput, context: CommandContext) {
  // 1. Feature flag check (user already authenticated by handleCommand)
  if (!(await hasFeature(context.user!.id, "aiChat"))) {
    throw new ForbiddenError("AI Chat is not enabled for this account");
  }

  // 2. Classify intent (now AFTER auth)
  const intent = await classifyIntent(input.question);

  // 3. Route to appropriate handler
  if (intent === "action") {
    const result = await evaluateActionsCommand(
      { patientId: input.patientId, message: input.question },
      context
    );
    return { type: "actions" as const, ...result };
  }

  const result = await answerQuestionCommand(input, context);
  return { type: "answer" as const, ...result };
}

export async function POST(request: NextRequest) {
  return handleCommand(request, {
    schema: answerQuestionSchema,
    handler: chatHandler,
  });
}
