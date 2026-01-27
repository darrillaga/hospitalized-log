import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  listWhitelistCommand,
  createWhitelistCommand,
  listWhitelistSchema,
  createWhitelistSchema,
} from "@/lib/modules/admin/admin.module";

export async function GET(request: NextRequest) {
  return handleCommand(request, {
    schema: listWhitelistSchema,
    handler: listWhitelistCommand,
  });
}

export async function POST(request: NextRequest) {
  return handleCommand(request, {
    schema: createWhitelistSchema,
    handler: createWhitelistCommand,
    successStatus: 201,
  });
}
