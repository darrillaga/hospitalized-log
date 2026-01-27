import { CommandContext } from "@/lib/modules/core/types/context";
import { ValidationError, ForbiddenError } from "@/lib/modules/core/errors";
import { validatePatientAccess } from "@/lib/api-utils";
import { sendTextMessage, formatPhoneNumber, isWhatsAppConfigured } from "@/lib/whatsapp";
import { notificationRepository } from "../repositories/notification.repository";
import { SendNotificationInput } from "../dto/notification.dto";

export async function sendNotificationCommand(
  input: SendNotificationInput,
  context: CommandContext
) {
  if (!isWhatsAppConfigured()) {
    throw new ValidationError("WhatsApp is not configured");
  }

  const notification = await notificationRepository.findById(input.notificationId);
  if (!notification) {
    throw new ValidationError("Notification not found");
  }

  const userId = context.user!.id;
  const access = await validatePatientAccess(userId, notification.patientId, "CAREGIVER");
  if (!access) {
    throw new ForbiddenError("Access denied");
  }

  const featureFlags = await notificationRepository.findFeatureFlags(userId);
  if (!featureFlags?.whatsappNotifications) {
    throw new ForbiddenError("WhatsApp notifications require premium subscription");
  }

  // Send to all pending recipients
  const results = await Promise.all(
    notification.recipients
      .filter((r) => r.status === "PENDING")
      .map(async (recipient) => {
        const result = await sendTextMessage({
          to: formatPhoneNumber(recipient.phoneNumber),
          text: `${notification.title}\n\n${notification.body}`,
        });

        await notificationRepository.updateRecipient(recipient.id, {
          status: result.success ? "SENT" : "FAILED",
          sentAt: result.success ? new Date() : null,
          messageId: result.messageId,
          errorMessage: result.error,
        });

        return {
          phoneNumber: recipient.phoneNumber,
          ...result,
        };
      })
  );

  // Update notification status
  const allSent = results.every((r) => r.success);
  const anySent = results.some((r) => r.success);

  await notificationRepository.update(notification.id, {
    status: allSent ? "SENT" : anySent ? "SENT" : "FAILED",
    sentAt: anySent ? new Date() : null,
    failedAt: !anySent ? new Date() : null,
    errorMessage: !anySent
      ? results
          .map((r) => r.error)
          .filter(Boolean)
          .join(", ")
      : null,
  });

  return { success: anySent, results };
}
