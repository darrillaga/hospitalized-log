import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  getTimelineCommand,
  getTimelineSchema,
} from "@/lib/modules/timeline/timeline.module";

export async function GET(request: NextRequest) {
  return handleCommand(request, {
    schema: getTimelineSchema,
    handler: getTimelineCommand,
  });
}
