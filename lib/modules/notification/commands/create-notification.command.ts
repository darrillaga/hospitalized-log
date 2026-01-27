import { CommandContext } from "@/lib/modules/core/types/context";
import { ForbiddenError } from "@/lib/modules/core/errors";
import { notificationRepository } from "../repositories/notification.repository";
import { CreateNotificationInput } from "../dto/notification.dto";

export async function createNotificationCommand(
  input: CreateNotificationInput,
  context: CommandContext
) {
  const userId = context.user!.id;

  // Check premium feature
  const featureFlags = await notificationRepository.findFeatureFlags(userId);
  if (!featureFlags?.whatsappNotifications) {
    throw new ForbiddenError("WhatsApp notifications require premium subscription");
  }

  const notification = await notificationRepository.create({
    patient: { connect: { id: input.patientId } },
    type: input.type,
    title: input.title,
    body: input.body,
    scheduledFor: input.scheduledFor ? new Date(input.scheduledFor) : null,
    referenceId: input.referenceId,
    recipients: {
      create: input.recipientPhones.map((phone) => ({
        phoneNumber: phone,
      })),
    },
  });

  return notification;
}
