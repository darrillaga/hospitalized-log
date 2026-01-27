import { NextRequest } from "next/server";
import { handleCommandWithParams } from "@/lib/modules/core/core.module";
import {
  getQuestionCommand,
  updateQuestionCommand,
  deleteQuestionCommand,
  getQuestionSchema,
  updateQuestionSchema,
  deleteQuestionSchema,
} from "@/lib/modules/question/question.module";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: getQuestionSchema,
    handler: getQuestionCommand,
  });
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: updateQuestionSchema,
    handler: updateQuestionCommand,
  });
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: deleteQuestionSchema,
    handler: deleteQuestionCommand,
  });
}
