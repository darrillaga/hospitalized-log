import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  listRoundsCommand,
  createRoundCommand,
  listRoundsSchema,
  createRoundSchema,
} from "@/lib/modules/round/round.module";

export async function GET(request: NextRequest) {
  return handleCommand(request, {
    schema: listRoundsSchema,
    handler: listRoundsCommand,
  });
}

export async function POST(request: NextRequest) {
  return handleCommand(request, {
    schema: createRoundSchema,
    requiredRole: "CAREGIVER",
    handler: createRoundCommand,
    successStatus: 201,
  });
}
