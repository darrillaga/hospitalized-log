import { CommandContext } from "@/lib/modules/core/types/context";
import { ForbiddenError } from "@/lib/modules/core/errors";
import { notificationRepository } from "../repositories/notification.repository";
import { UpdateNotificationSettingsInput } from "../dto/notification.dto";

export async function updateNotificationSettingsCommand(
  input: UpdateNotificationSettingsInput,
  context: CommandContext
) {
  const userId = context.user!.id;

  const featureFlags = await notificationRepository.findFeatureFlags(userId);
  if (!featureFlags?.whatsappNotifications) {
    throw new ForbiddenError("WhatsApp notifications require premium subscription");
  }

  const settings = await notificationRepository.upsertSettings(input.patientId, {
    enabled: input.enabled,
    roundReminderMinutes: input.roundReminderMinutes,
  });

  return settings;
}
