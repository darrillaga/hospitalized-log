import { z } from "zod";
import { NotificationType } from "@prisma/client";

export const createNotificationSchema = z.object({
  patientId: z.string().min(1),
  type: z.nativeEnum(NotificationType),
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(2000),
  scheduledFor: z.string().datetime().optional(),
  referenceId: z.string().optional(),
  recipientPhones: z.array(z.string()).min(1),
});

export const listNotificationsSchema = z.object({
  patientId: z.string().min(1, "patientId is required"),
  status: z.string().optional(),
  limit: z.coerce.number().int().positive().default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const getNotificationSettingsSchema = z.object({
  patientId: z.string().min(1, "patientId is required"),
});

export const updateNotificationSettingsSchema = z.object({
  patientId: z.string().min(1),
  enabled: z.boolean().optional(),
  roundReminderMinutes: z.number().min(15).max(1440).optional(),
});

export const sendNotificationSchema = z.object({
  notificationId: z.string().min(1),
});

export const testNotificationSchema = z.object({
  patientId: z.string().min(1),
  phoneNumber: z.string().min(1),
  message: z.string().min(1).max(1000).optional(),
});

export const triggerRemindersSchema = z.object({});

export type CreateNotificationInput = z.infer<typeof createNotificationSchema>;
export type ListNotificationsInput = z.infer<typeof listNotificationsSchema>;
export type GetNotificationSettingsInput = z.infer<typeof getNotificationSettingsSchema>;
export type UpdateNotificationSettingsInput = z.infer<typeof updateNotificationSettingsSchema>;
export type SendNotificationInput = z.infer<typeof sendNotificationSchema>;
export type TestNotificationInput = z.infer<typeof testNotificationSchema>;
export type TriggerRemindersInput = z.infer<typeof triggerRemindersSchema>;
