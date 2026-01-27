import { CommandContext } from "@/lib/modules/core/types/context";
import { notificationRepository } from "../repositories/notification.repository";
import { GetNotificationSettingsInput } from "../dto/notification.dto";

export async function getNotificationSettingsCommand(
  input: GetNotificationSettingsInput,
  context: CommandContext
) {
  const userId = context.user!.id;

  let settings = await notificationRepository.findSettings(input.patientId);
  if (!settings) {
    settings = await notificationRepository.upsertSettings(input.patientId, {});
  }

  const featureFlags = await notificationRepository.findFeatureFlags(userId);

  return {
    ...settings,
    isPremium: featureFlags?.whatsappNotifications ?? false,
  };
}
