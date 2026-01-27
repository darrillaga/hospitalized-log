import { prisma } from "@/lib/db";
import { Prisma, NotificationStatus } from "@prisma/client";

const notificationWithRecipients = {
  include: {
    recipients: true,
  },
} as const;

const notificationWithRecipientsAndPatient = {
  include: {
    recipients: true,
    patient: true,
  },
} as const;

class NotificationRepository {
  async findMany(filters: {
    patientId: string;
    status?: string;
    take?: number;
    skip?: number;
  }) {
    const where: Prisma.NotificationWhereInput = {
      patientId: filters.patientId,
    };
    if (
      filters.status &&
      ["PENDING", "SENT", "FAILED"].includes(filters.status)
    ) {
      where.status = filters.status as NotificationStatus;
    }

    const [notifications, total] = await Promise.all([
      prisma.notification.findMany({
        where,
        ...notificationWithRecipients,
        orderBy: { createdAt: "desc" },
        take: filters.take,
        skip: filters.skip,
      }),
      prisma.notification.count({ where }),
    ]);

    return { notifications, total };
  }

  async findById(id: string) {
    return prisma.notification.findUnique({
      where: { id },
      ...notificationWithRecipientsAndPatient,
    });
  }

  async create(data: Prisma.NotificationCreateInput) {
    return prisma.notification.create({
      data,
      ...notificationWithRecipients,
    });
  }

  async update(id: string, data: Prisma.NotificationUpdateInput) {
    return prisma.notification.update({
      where: { id },
      data,
    });
  }

  async updateRecipient(
    id: string,
    data: Prisma.NotificationRecipientUpdateInput
  ) {
    return prisma.notificationRecipient.update({
      where: { id },
      data,
    });
  }

  // Settings
  async findSettings(patientId: string) {
    return prisma.notificationSettings.findUnique({
      where: { patientId },
    });
  }

  async upsertSettings(
    patientId: string,
    data: { enabled?: boolean; roundReminderMinutes?: number }
  ) {
    return prisma.notificationSettings.upsert({
      where: { patientId },
      update: data,
      create: {
        patientId,
        enabled: data.enabled ?? true,
        roundReminderMinutes: data.roundReminderMinutes ?? 60,
      },
    });
  }

  async findFeatureFlags(userId: string) {
    return prisma.featureFlag.findUnique({
      where: { userId },
    });
  }

  // For trigger-reminders
  async findPatientsWithEnabledSettings() {
    const now = new Date();
    return prisma.notificationSettings.findMany({
      where: { enabled: true },
      include: {
        patient: {
          include: {
            emergencyContacts: true,
            medicalRounds: {
              where: {
                scheduledAt: {
                  gte: now,
                  lte: new Date(now.getTime() + 24 * 60 * 60 * 1000),
                },
                completedAt: null,
              },
            },
            users: {
              where: { role: { in: ["OWNER", "CAREGIVER"] } },
              include: {
                user: { include: { featureFlags: true } },
              },
            },
          },
        },
      },
    });
  }

  async findExistingRoundNotification(patientId: string, roundId: string) {
    return prisma.notification.findFirst({
      where: {
        patientId,
        referenceId: roundId,
        type: "ROUND_REMINDER",
        status: "SENT",
      },
    });
  }
}

export const notificationRepository = new NotificationRepository();
