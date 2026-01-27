import { NextRequest } from "next/server";
import { handleCommandWithParams } from "@/lib/modules/core/core.module";
import {
  getRoundCommand,
  updateRoundCommand,
  deleteRoundCommand,
  getRoundSchema,
  updateRoundSchema,
  deleteRoundSchema,
} from "@/lib/modules/round/round.module";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: getRoundSchema,
    handler: getRoundCommand,
  });
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: updateRoundSchema,
    handler: updateRoundCommand,
  });
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: deleteRoundSchema,
    handler: deleteRoundCommand,
  });
}
