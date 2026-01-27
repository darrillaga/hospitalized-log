import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  listFeatureFlagsCommand,
  updateFeatureFlagsCommand,
  listFeatureFlagsSchema,
  updateFeatureFlagsSchema,
} from "@/lib/modules/admin/admin.module";

export async function GET(request: NextRequest) {
  return handleCommand(request, {
    schema: listFeatureFlagsSchema,
    handler: listFeatureFlagsCommand,
  });
}

export async function PUT(request: NextRequest) {
  return handleCommand(request, {
    schema: updateFeatureFlagsSchema,
    handler: updateFeatureFlagsCommand,
  });
}
