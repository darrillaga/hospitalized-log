import { NextRequest, NextResponse } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  answerQuestionCommand,
  answerQuestionSchema,
  evaluateActionsCommand,
  evaluateActionsSchema,
} from "@/lib/modules/ai/ai.module";
import { classifyIntent } from "@/lib/modules/ai/ai.module";

export async function POST(request: NextRequest) {
  try {
    const body = await request.clone().json();
    const message = body.question ?? body.message ?? "";
    const patientId = body.patientId ?? "";

    // Classify intent
    const intent = await classifyIntent(message);

    if (intent === "action") {
      // Route to action evaluation
      const actionRequest = new Request(request.url, {
        method: "POST",
        headers: request.headers,
        body: JSON.stringify({
          patientId,
          message,
        }),
      });

      return handleCommand(new NextRequest(actionRequest), {
        schema: evaluateActionsSchema,
        handler: async (input, context) => {
          const result = await evaluateActionsCommand(input, context);
          return {
            type: "actions" as const,
            ...result,
          };
        },
      });
    }

    // Default: route to question answering
    return handleCommand(request, {
      schema: answerQuestionSchema,
      handler: async (input, context) => {
        const result = await answerQuestionCommand(input, context);
        return {
          type: "answer" as const,
          ...result,
        };
      },
    });
  } catch (error) {
    console.error("Chat route error:", error);
    return NextResponse.json(
      { error: "Error procesando el mensaje" },
      { status: 500 }
    );
  }
}
