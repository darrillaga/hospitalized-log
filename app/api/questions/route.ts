import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  listQuestionsCommand,
  createQuestionCommand,
  listQuestionsSchema,
  createQuestionSchema,
} from "@/lib/modules/question/question.module";

export async function GET(request: NextRequest) {
  return handleCommand(request, {
    schema: listQuestionsSchema,
    handler: listQuestionsCommand,
  });
}

export async function POST(request: NextRequest) {
  return handleCommand(request, {
    schema: createQuestionSchema,
    requiredRole: "CAREGIVER",
    handler: createQuestionCommand,
    successStatus: 201,
  });
}
