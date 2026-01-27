import { CommandContext } from "@/lib/modules/core/types/context";
import { ValidationError, ForbiddenError } from "@/lib/modules/core/errors";
import { sendTextMessage, formatPhoneNumber, isWhatsAppConfigured } from "@/lib/whatsapp";
import { prisma } from "@/lib/db";
import { notificationRepository } from "../repositories/notification.repository";
import { TestNotificationInput } from "../dto/notification.dto";

export async function testNotificationCommand(
  input: TestNotificationInput,
  context: CommandContext
) {
  if (!isWhatsAppConfigured()) {
    throw new ValidationError(
      "WhatsApp is not configured. Set WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN environment variables."
    );
  }

  const userId = context.user!.id;
  const featureFlags = await notificationRepository.findFeatureFlags(userId);
  if (!featureFlags?.whatsappNotifications) {
    throw new ForbiddenError("WhatsApp notifications require premium subscription");
  }

  const patient = await prisma.patient.findUnique({
    where: { id: input.patientId },
  });

  const testMessage =
    input.message ||
    `Mensaje de prueba del sistema de coordinacion de cuidados hospitalarios.\n\nPaciente: ${patient?.name || "N/A"}\n\nEste es un mensaje de prueba. Si lo recibiste correctamente, las notificaciones estan funcionando.`;

  const result = await sendTextMessage({
    to: formatPhoneNumber(input.phoneNumber),
    text: testMessage,
  });

  // Create a test notification record
  await notificationRepository.create({
    patient: { connect: { id: input.patientId } },
    type: "GENERAL",
    title: "Mensaje de prueba",
    body: testMessage,
    status: result.success ? "SENT" : "FAILED",
    sentAt: result.success ? new Date() : null,
    failedAt: result.success ? null : new Date(),
    errorMessage: result.error,
    recipients: {
      create: {
        phoneNumber: input.phoneNumber,
        status: result.success ? "SENT" : "FAILED",
        sentAt: result.success ? new Date() : null,
        messageId: result.messageId,
        errorMessage: result.error,
      },
    },
  });

  return {
    success: result.success,
    messageId: result.messageId,
    error: result.error,
  };
}
