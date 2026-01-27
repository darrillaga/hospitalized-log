import { NextRequest } from "next/server";
import { handleCommandWithParams } from "@/lib/modules/core/core.module";
import {
  updateVisitorCommand,
  deleteVisitorCommand,
  updateVisitorSchema,
  deleteVisitorSchema,
} from "@/lib/modules/visitor/visitor.module";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: updateVisitorSchema,
    handler: updateVisitorCommand,
  });
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: deleteVisitorSchema,
    handler: deleteVisitorCommand,
  });
}
