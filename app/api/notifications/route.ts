import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  listNotificationsCommand,
  createNotificationCommand,
  listNotificationsSchema,
  createNotificationSchema,
} from "@/lib/modules/notification/notification.module";

export async function GET(request: NextRequest) {
  return handleCommand(request, {
    schema: listNotificationsSchema,
    handler: listNotificationsCommand,
  });
}

export async function POST(request: NextRequest) {
  return handleCommand(request, {
    schema: createNotificationSchema,
    requiredRole: "CAREGIVER",
    handler: createNotificationCommand,
    successStatus: 201,
  });
}
