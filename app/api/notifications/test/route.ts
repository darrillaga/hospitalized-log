import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  testNotificationCommand,
  testNotificationSchema,
} from "@/lib/modules/notification/notification.module";

export async function POST(request: NextRequest) {
  return handleCommand(request, {
    schema: testNotificationSchema,
    requiredRole: "CAREGIVER",
    handler: testNotificationCommand,
  });
}
