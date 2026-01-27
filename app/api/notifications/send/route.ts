import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  sendNotificationCommand,
  sendNotificationSchema,
} from "@/lib/modules/notification/notification.module";

export async function POST(request: NextRequest) {
  return handleCommand(request, {
    schema: sendNotificationSchema,
    handler: sendNotificationCommand,
  });
}
