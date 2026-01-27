import { CommandContext } from "@/lib/modules/core/types/context";
import { sendRoundReminder, isWhatsAppConfigured } from "@/lib/whatsapp";
import { notificationRepository } from "../repositories/notification.repository";
import { TriggerRemindersInput } from "../dto/notification.dto";

export async function triggerRemindersCommand(
  _input: TriggerRemindersInput,
  _context: CommandContext
) {
  if (!isWhatsAppConfigured()) {
    return { error: "WhatsApp not configured", sent: 0 };
  }

  const now = new Date();
  const patientsWithSettings =
    await notificationRepository.findPatientsWithEnabledSettings();

  const sentNotifications: string[] = [];
  const errors: string[] = [];

  for (const settings of patientsWithSettings) {
    const { patient } = settings;

    // Check if any user with access has premium WhatsApp notifications
    const hasPremium = patient.users.some((up) =>
      up.user.featureFlags.some((ff) => ff.whatsappNotifications)
    );
    if (!hasPremium) continue;

    // Get phone numbers from emergency contacts
    const phoneNumbers = patient.emergencyContacts
      .map((c) => c.phone)
      .filter(Boolean);
    if (phoneNumbers.length === 0) continue;

    for (const round of patient.medicalRounds) {
      if (!round.scheduledAt) continue;

      const reminderTime = new Date(
        round.scheduledAt.getTime() - settings.roundReminderMinutes * 60 * 1000
      );

      // Check if it's time to send the reminder (within 5 minute window)
      const timeDiff = Math.abs(now.getTime() - reminderTime.getTime());
      const fiveMinutes = 5 * 60 * 1000;
      if (timeDiff > fiveMinutes) continue;

      // Check if notification already sent for this round
      const existing =
        await notificationRepository.findExistingRoundNotification(
          patient.id,
          round.id
        );
      if (existing) continue;

      // Create notification record
      const notification = await notificationRepository.create({
        patient: { connect: { id: patient.id } },
        type: "ROUND_REMINDER",
        title: "Recordatorio de Ronda Medica",
        body: `Ronda con Dr. ${round.doctorName}${round.specialty ? ` (${round.specialty})` : ""}`,
        referenceId: round.id,
        recipients: {
          create: phoneNumbers.map((phone) => ({ phoneNumber: phone })),
        },
      });

      // Send to all recipients
      for (const recipient of notification.recipients) {
        const result = await sendRoundReminder({
          to: recipient.phoneNumber,
          patientName: patient.name,
          doctorName: round.doctorName,
          specialty: round.specialty || undefined,
          scheduledTime: round.scheduledAt,
        });

        await notificationRepository.updateRecipient(recipient.id, {
          status: result.success ? "SENT" : "FAILED",
          sentAt: result.success ? new Date() : null,
          messageId: result.messageId,
          errorMessage: result.error,
        });

        if (result.success) {
          sentNotifications.push(
            `Round reminder for ${patient.name} to ${recipient.phoneNumber}`
          );
        } else {
          errors.push(
            `Failed to send to ${recipient.phoneNumber}: ${result.error}`
          );
        }
      }

      // Update notification status
      const sentCount = notification.recipients.filter(
        (r) => r.status !== "FAILED"
      ).length;

      await notificationRepository.update(notification.id, {
        status: sentCount > 0 ? "SENT" : "FAILED",
        sentAt: sentCount > 0 ? new Date() : null,
        failedAt: sentCount === 0 ? new Date() : null,
      });
    }
  }

  return {
    success: true,
    sent: sentNotifications.length,
    notifications: sentNotifications,
    errors,
  };
}
