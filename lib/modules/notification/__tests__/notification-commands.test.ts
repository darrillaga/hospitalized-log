import { describe, it, expect, vi, beforeEach } from "vitest";
import { createNotificationCommand } from "../commands/create-notification.command";
import { listNotificationsCommand } from "../commands/list-notifications.command";
import { getNotificationSettingsCommand } from "../commands/get-notification-settings.command";
import { updateNotificationSettingsCommand } from "../commands/update-notification-settings.command";
import { sendNotificationCommand } from "../commands/send-notification.command";
import { testNotificationCommand } from "../commands/test-notification.command";
import { triggerRemindersCommand } from "../commands/trigger-reminders.command";
import { CommandContext } from "@/lib/modules/core/types/context";

vi.mock("../repositories/notification.repository", () => ({
  notificationRepository: {
    findMany: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateRecipient: vi.fn(),
    findSettings: vi.fn(),
    upsertSettings: vi.fn(),
    findFeatureFlags: vi.fn(),
    findPatientsWithEnabledSettings: vi.fn(),
    findExistingRoundNotification: vi.fn(),
  },
}));

vi.mock("@/lib/whatsapp", () => ({
  isWhatsAppConfigured: vi.fn(),
  sendTextMessage: vi.fn(),
  formatPhoneNumber: vi.fn((p: string) => p),
  sendRoundReminder: vi.fn(),
}));

vi.mock("@/lib/api-utils", () => ({
  validatePatientAccess: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    patient: { findUnique: vi.fn() },
  },
}));

import { notificationRepository } from "../repositories/notification.repository";
import { isWhatsAppConfigured, sendTextMessage, sendRoundReminder } from "@/lib/whatsapp";
import { validatePatientAccess } from "@/lib/api-utils";
import { prisma } from "@/lib/db";

function makeContext(): CommandContext {
  return {
    user: { id: "user-1", email: "t@t.com", name: "T", image: null, role: "USER" as const },
    patientAccess: null,
  };
}

describe("createNotificationCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("throws ForbiddenError without premium", async () => {
    vi.mocked(notificationRepository.findFeatureFlags).mockResolvedValue(null);

    await expect(
      createNotificationCommand(
        {
          patientId: "pat-1",
          type: "GENERAL" as never,
          title: "Test",
          body: "Body",
          recipientPhones: ["+1234"],
        },
        makeContext()
      )
    ).rejects.toThrow("premium");
  });

  it("creates notification with recipients", async () => {
    vi.mocked(notificationRepository.findFeatureFlags).mockResolvedValue({
      whatsappNotifications: true,
    } as never);
    const notification = { id: "n-1", title: "Test" };
    vi.mocked(notificationRepository.create).mockResolvedValue(notification as never);

    const result = await createNotificationCommand(
      {
        patientId: "pat-1",
        type: "GENERAL" as never,
        title: "Test",
        body: "Body",
        recipientPhones: ["+1234", "+5678"],
      },
      makeContext()
    );

    expect(result).toEqual(notification);
    expect(notificationRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        patient: { connect: { id: "pat-1" } },
        title: "Test",
        recipients: {
          create: [{ phoneNumber: "+1234" }, { phoneNumber: "+5678" }],
        },
      })
    );
  });
});

describe("listNotificationsCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns paginated notifications", async () => {
    vi.mocked(notificationRepository.findMany).mockResolvedValue({
      notifications: [{ id: "n-1" }],
      total: 5,
    } as never);

    const result = await listNotificationsCommand(
      { patientId: "pat-1", status: "SENT", limit: 10, offset: 0 },
      makeContext()
    );

    expect(result).toEqual({
      notifications: [{ id: "n-1" }],
      total: 5,
      limit: 10,
      offset: 0,
    });
    expect(notificationRepository.findMany).toHaveBeenCalledWith({
      patientId: "pat-1",
      status: "SENT",
      take: 10,
      skip: 0,
    });
  });
});

describe("getNotificationSettingsCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns existing settings with isPremium flag", async () => {
    const settings = { id: "ns-1", enabled: true, roundReminderMinutes: 60 };
    vi.mocked(notificationRepository.findSettings).mockResolvedValue(settings as never);
    vi.mocked(notificationRepository.findFeatureFlags).mockResolvedValue({
      whatsappNotifications: true,
    } as never);

    const result = await getNotificationSettingsCommand(
      { patientId: "pat-1" },
      makeContext()
    );

    expect(result).toEqual({ ...settings, isPremium: true });
  });

  it("creates default settings when none exist", async () => {
    vi.mocked(notificationRepository.findSettings).mockResolvedValue(null);
    const defaultSettings = { id: "ns-1", enabled: true };
    vi.mocked(notificationRepository.upsertSettings).mockResolvedValue(defaultSettings as never);
    vi.mocked(notificationRepository.findFeatureFlags).mockResolvedValue(null);

    const result = await getNotificationSettingsCommand(
      { patientId: "pat-1" },
      makeContext()
    );

    expect(notificationRepository.upsertSettings).toHaveBeenCalledWith("pat-1", {});
    expect(result).toEqual({ ...defaultSettings, isPremium: false });
  });
});

describe("updateNotificationSettingsCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("throws ForbiddenError without premium", async () => {
    vi.mocked(notificationRepository.findFeatureFlags).mockResolvedValue(null);

    await expect(
      updateNotificationSettingsCommand(
        { patientId: "pat-1", enabled: true },
        makeContext()
      )
    ).rejects.toThrow("premium");
  });

  it("upserts settings when premium", async () => {
    vi.mocked(notificationRepository.findFeatureFlags).mockResolvedValue({
      whatsappNotifications: true,
    } as never);
    const settings = { id: "ns-1", enabled: false };
    vi.mocked(notificationRepository.upsertSettings).mockResolvedValue(settings as never);

    const result = await updateNotificationSettingsCommand(
      { patientId: "pat-1", enabled: false, roundReminderMinutes: 30 },
      makeContext()
    );

    expect(result).toEqual(settings);
    expect(notificationRepository.upsertSettings).toHaveBeenCalledWith("pat-1", {
      enabled: false,
      roundReminderMinutes: 30,
    });
  });
});

describe("sendNotificationCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("throws ValidationError when WhatsApp not configured", async () => {
    vi.mocked(isWhatsAppConfigured).mockReturnValue(false);

    await expect(
      sendNotificationCommand({ notificationId: "n-1" }, makeContext())
    ).rejects.toThrow("WhatsApp is not configured");
  });

  it("throws ValidationError when notification not found", async () => {
    vi.mocked(isWhatsAppConfigured).mockReturnValue(true);
    vi.mocked(notificationRepository.findById).mockResolvedValue(null);

    await expect(
      sendNotificationCommand({ notificationId: "n-1" }, makeContext())
    ).rejects.toThrow("Notification not found");
  });

  it("throws ForbiddenError when access denied", async () => {
    vi.mocked(isWhatsAppConfigured).mockReturnValue(true);
    vi.mocked(notificationRepository.findById).mockResolvedValue({
      id: "n-1",
      patientId: "pat-1",
      recipients: [],
    } as never);
    vi.mocked(validatePatientAccess).mockResolvedValue(null);

    await expect(
      sendNotificationCommand({ notificationId: "n-1" }, makeContext())
    ).rejects.toThrow("Access denied");
  });

  it("throws ForbiddenError without premium", async () => {
    vi.mocked(isWhatsAppConfigured).mockReturnValue(true);
    vi.mocked(notificationRepository.findById).mockResolvedValue({
      id: "n-1",
      patientId: "pat-1",
      recipients: [],
    } as never);
    vi.mocked(validatePatientAccess).mockResolvedValue({ role: "OWNER" } as never);
    vi.mocked(notificationRepository.findFeatureFlags).mockResolvedValue(null);

    await expect(
      sendNotificationCommand({ notificationId: "n-1" }, makeContext())
    ).rejects.toThrow("premium");
  });

  it("sends to PENDING recipients and updates status", async () => {
    vi.mocked(isWhatsAppConfigured).mockReturnValue(true);
    vi.mocked(notificationRepository.findById).mockResolvedValue({
      id: "n-1",
      patientId: "pat-1",
      title: "Test",
      body: "Body",
      recipients: [
        { id: "r-1", phoneNumber: "+1234", status: "PENDING" },
        { id: "r-2", phoneNumber: "+5678", status: "SENT" },
      ],
    } as never);
    vi.mocked(validatePatientAccess).mockResolvedValue({ role: "OWNER" } as never);
    vi.mocked(notificationRepository.findFeatureFlags).mockResolvedValue({
      whatsappNotifications: true,
    } as never);
    vi.mocked(sendTextMessage).mockResolvedValue({
      success: true,
      messageId: "msg-1",
    } as never);
    vi.mocked(notificationRepository.updateRecipient).mockResolvedValue({} as never);
    vi.mocked(notificationRepository.update).mockResolvedValue({} as never);

    const result = await sendNotificationCommand(
      { notificationId: "n-1" },
      makeContext()
    );

    expect(result.success).toBe(true);
    expect(sendTextMessage).toHaveBeenCalledTimes(1);
    expect(notificationRepository.updateRecipient).toHaveBeenCalledWith(
      "r-1",
      expect.objectContaining({ status: "SENT" })
    );
  });
});

describe("testNotificationCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("throws ValidationError when WhatsApp not configured", async () => {
    vi.mocked(isWhatsAppConfigured).mockReturnValue(false);

    await expect(
      testNotificationCommand(
        { patientId: "pat-1", phoneNumber: "+1234" },
        makeContext()
      )
    ).rejects.toThrow("WhatsApp is not configured");
  });

  it("throws ForbiddenError without premium", async () => {
    vi.mocked(isWhatsAppConfigured).mockReturnValue(true);
    vi.mocked(notificationRepository.findFeatureFlags).mockResolvedValue(null);

    await expect(
      testNotificationCommand(
        { patientId: "pat-1", phoneNumber: "+1234" },
        makeContext()
      )
    ).rejects.toThrow("premium");
  });

  it("sends test message and creates record", async () => {
    vi.mocked(isWhatsAppConfigured).mockReturnValue(true);
    vi.mocked(notificationRepository.findFeatureFlags).mockResolvedValue({
      whatsappNotifications: true,
    } as never);
    vi.mocked(prisma.patient.findUnique).mockResolvedValue({
      id: "pat-1",
      name: "John",
    } as never);
    vi.mocked(sendTextMessage).mockResolvedValue({
      success: true,
      messageId: "msg-1",
    } as never);
    vi.mocked(notificationRepository.create).mockResolvedValue({} as never);

    const result = await testNotificationCommand(
      { patientId: "pat-1", phoneNumber: "+1234" },
      makeContext()
    );

    expect(result.success).toBe(true);
    expect(result.messageId).toBe("msg-1");
    expect(sendTextMessage).toHaveBeenCalled();
    expect(notificationRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "GENERAL",
        title: "Mensaje de prueba",
      })
    );
  });
});

describe("triggerRemindersCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns early when WhatsApp not configured", async () => {
    vi.mocked(isWhatsAppConfigured).mockReturnValue(false);

    const result = await triggerRemindersCommand({}, makeContext());

    expect(result).toEqual({ error: "WhatsApp not configured", sent: 0 });
  });

  it("skips patients without premium", async () => {
    vi.mocked(isWhatsAppConfigured).mockReturnValue(true);
    vi.mocked(notificationRepository.findPatientsWithEnabledSettings).mockResolvedValue([
      {
        roundReminderMinutes: 60,
        patient: {
          id: "pat-1",
          name: "John",
          emergencyContacts: [{ phone: "+1234" }],
          medicalRounds: [{ id: "r-1", scheduledAt: new Date(), doctorName: "Dr. X" }],
          users: [{ user: { featureFlags: [{ whatsappNotifications: false }] } }],
        },
      },
    ] as never);

    const result = await triggerRemindersCommand({}, makeContext());

    expect(result.sent).toBe(0);
    expect(sendRoundReminder).not.toHaveBeenCalled();
  });

  it("skips patients with no phone numbers", async () => {
    vi.mocked(isWhatsAppConfigured).mockReturnValue(true);
    vi.mocked(notificationRepository.findPatientsWithEnabledSettings).mockResolvedValue([
      {
        roundReminderMinutes: 60,
        patient: {
          id: "pat-1",
          name: "John",
          emergencyContacts: [],
          medicalRounds: [{ id: "r-1", scheduledAt: new Date(), doctorName: "Dr. X" }],
          users: [{ user: { featureFlags: [{ whatsappNotifications: true }] } }],
        },
      },
    ] as never);

    const result = await triggerRemindersCommand({}, makeContext());

    expect(result.sent).toBe(0);
  });

  it("skips rounds outside time window", async () => {
    vi.mocked(isWhatsAppConfigured).mockReturnValue(true);
    const farFuture = new Date(Date.now() + 24 * 60 * 60 * 1000);
    vi.mocked(notificationRepository.findPatientsWithEnabledSettings).mockResolvedValue([
      {
        roundReminderMinutes: 60,
        patient: {
          id: "pat-1",
          name: "John",
          emergencyContacts: [{ phone: "+1234" }],
          medicalRounds: [{ id: "r-1", scheduledAt: farFuture, doctorName: "Dr. X" }],
          users: [{ user: { featureFlags: [{ whatsappNotifications: true }] } }],
        },
      },
    ] as never);

    const result = await triggerRemindersCommand({}, makeContext());

    expect(result.sent).toBe(0);
  });

  it("skips already-sent notifications", async () => {
    vi.useFakeTimers();
    const now = new Date("2024-06-15T10:00:00.000Z");
    vi.setSystemTime(now);

    vi.mocked(isWhatsAppConfigured).mockReturnValue(true);
    const scheduledAt = new Date(now.getTime() + 60 * 60 * 1000);
    vi.mocked(notificationRepository.findPatientsWithEnabledSettings).mockResolvedValue([
      {
        roundReminderMinutes: 60,
        patient: {
          id: "pat-1",
          name: "John",
          emergencyContacts: [{ phone: "+1234" }],
          medicalRounds: [{ id: "r-1", scheduledAt, doctorName: "Dr. X" }],
          users: [{ user: { featureFlags: [{ whatsappNotifications: true }] } }],
        },
      },
    ] as never);
    vi.mocked(notificationRepository.findExistingRoundNotification).mockResolvedValue({
      id: "existing",
    } as never);

    const result = await triggerRemindersCommand({}, makeContext());

    expect(result.sent).toBe(0);
    expect(sendRoundReminder).not.toHaveBeenCalled();

    vi.useRealTimers();
  });

  it("sends reminders within time window", async () => {
    vi.useFakeTimers();
    const now = new Date("2024-06-15T10:00:00.000Z");
    vi.setSystemTime(now);

    vi.mocked(isWhatsAppConfigured).mockReturnValue(true);
    const scheduledAt = new Date(now.getTime() + 60 * 60 * 1000);
    vi.mocked(notificationRepository.findPatientsWithEnabledSettings).mockResolvedValue([
      {
        roundReminderMinutes: 60,
        patient: {
          id: "pat-1",
          name: "John",
          emergencyContacts: [{ phone: "+1234" }],
          medicalRounds: [{ id: "r-1", scheduledAt, doctorName: "Dr. X", specialty: "Cardiology" }],
          users: [{ user: { featureFlags: [{ whatsappNotifications: true }] } }],
        },
      },
    ] as never);
    vi.mocked(notificationRepository.findExistingRoundNotification).mockResolvedValue(null);
    vi.mocked(notificationRepository.create).mockResolvedValue({
      id: "notif-1",
      recipients: [{ id: "r-1", phoneNumber: "+1234", status: "PENDING" }],
    } as never);
    vi.mocked(sendRoundReminder).mockResolvedValue({
      success: true,
      messageId: "msg-1",
    } as never);
    vi.mocked(notificationRepository.updateRecipient).mockResolvedValue({} as never);
    vi.mocked(notificationRepository.update).mockResolvedValue({} as never);

    const result = await triggerRemindersCommand({}, makeContext());

    expect(result.sent).toBe(1);
    expect(sendRoundReminder).toHaveBeenCalledWith(
      expect.objectContaining({
        patientName: "John",
        doctorName: "Dr. X",
        specialty: "Cardiology",
      })
    );

    vi.useRealTimers();
  });
});
