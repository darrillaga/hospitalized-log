import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  searchUsersCommand,
  searchUsersSchema,
} from "@/lib/modules/member/member.module";

export async function GET(request: NextRequest) {
  return handleCommand(request, {
    schema: searchUsersSchema,
    handler: searchUsersCommand,
  });
}
