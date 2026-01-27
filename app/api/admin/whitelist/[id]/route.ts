import { NextRequest } from "next/server";
import { handleCommandWithParams } from "@/lib/modules/core/core.module";
import {
  deleteWhitelistCommand,
  deleteWhitelistSchema,
} from "@/lib/modules/admin/admin.module";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: deleteWhitelistSchema,
    handler: deleteWhitelistCommand,
  });
}
