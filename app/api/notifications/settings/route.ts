import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  getNotificationSettingsCommand,
  updateNotificationSettingsCommand,
  getNotificationSettingsSchema,
  updateNotificationSettingsSchema,
} from "@/lib/modules/notification/notification.module";

export async function GET(request: NextRequest) {
  return handleCommand(request, {
    schema: getNotificationSettingsSchema,
    handler: getNotificationSettingsCommand,
  });
}

export async function PUT(request: NextRequest) {
  return handleCommand(request, {
    schema: updateNotificationSettingsSchema,
    requiredRole: "CAREGIVER",
    handler: updateNotificationSettingsCommand,
  });
}
