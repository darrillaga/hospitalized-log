import { CommandContext } from "@/lib/modules/core/types/context";
import { notificationRepository } from "../repositories/notification.repository";
import { ListNotificationsInput } from "../dto/notification.dto";

export async function listNotificationsCommand(
  input: ListNotificationsInput,
  _context: CommandContext
) {
  const { notifications, total } = await notificationRepository.findMany({
    patientId: input.patientId,
    status: input.status,
    take: input.limit,
    skip: input.offset,
  });

  return {
    notifications,
    total,
    limit: input.limit,
    offset: input.offset,
  };
}
