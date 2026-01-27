import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  listVisitorsCommand,
  createVisitorCommand,
  listVisitorsSchema,
  createVisitorSchema,
} from "@/lib/modules/visitor/visitor.module";

export async function GET(request: NextRequest) {
  return handleCommand(request, {
    schema: listVisitorsSchema,
    handler: listVisitorsCommand,
  });
}

export async function POST(request: NextRequest) {
  return handleCommand(request, {
    schema: createVisitorSchema,
    requiredRole: "CAREGIVER",
    handler: createVisitorCommand,
    successStatus: 201,
  });
}
