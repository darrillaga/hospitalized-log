// Notification module - public API

// Commands
export { createNotificationCommand } from "./commands/create-notification.command";
export { listNotificationsCommand } from "./commands/list-notifications.command";
export { getNotificationSettingsCommand } from "./commands/get-notification-settings.command";
export { updateNotificationSettingsCommand } from "./commands/update-notification-settings.command";
export { sendNotificationCommand } from "./commands/send-notification.command";
export { testNotificationCommand } from "./commands/test-notification.command";
export { triggerRemindersCommand } from "./commands/trigger-reminders.command";

// DTOs
export type {
  CreateNotificationInput,
  ListNotificationsInput,
  GetNotificationSettingsInput,
  UpdateNotificationSettingsInput,
  SendNotificationInput,
  TestNotificationInput,
  TriggerRemindersInput,
} from "./dto/notification.dto";
export {
  createNotificationSchema,
  listNotificationsSchema,
  getNotificationSettingsSchema,
  updateNotificationSettingsSchema,
  sendNotificationSchema,
  testNotificationSchema,
  triggerRemindersSchema,
} from "./dto/notification.dto";

// Repository
export { notificationRepository } from "./repositories/notification.repository";
