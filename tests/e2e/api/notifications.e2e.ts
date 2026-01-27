import { describe, it, expect, beforeEach } from "vitest";
import { GET, POST } from "@/app/api/notifications/route";
import {
  initializeAuthenticatedUserMocks,
  initializeUnauthenticatedMocks,
  initializeViewerUserMocks,
  initializeUserWithoutPatientAccess,
  initializePremiumUserMocks,
} from "../../helpers/mock-initializers";
import { prismaMock, createMockNotification, createMockFeatureFlags } from "../../__mocks__/prisma";
import { createTestRequest, parseResponse, withPatientId } from "../../helpers/test-client";
import { pendingNotification, sentNotification } from "../../fixtures/patients";

describe("/api/notifications", () => {
  describe("GET /api/notifications", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/notifications", withPatientId("patient-1"));

      const response = await GET(request as never);

      expect(response.status).toBe(401);
    });

    it("returns 400 when patientId is missing", async () => {
      initializeAuthenticatedUserMocks();

      const request = createTestRequest("/api/notifications");

      const response = await GET(request as never);

      expect(response.status).toBe(400);
    });

    it("returns 403 when user has no access to patient", async () => {
      initializeUserWithoutPatientAccess();

      const request = createTestRequest("/api/notifications", withPatientId("patient-1"));

      const response = await GET(request as never);

      expect(response.status).toBe(403);
    });

    it("returns notifications for authorized user", async () => {
      const { patient } = initializeAuthenticatedUserMocks();

      const mockNotifications = [
        { ...pendingNotification, recipients: [] },
        { ...sentNotification, recipients: [] },
      ];

      prismaMock.notification.findMany.mockResolvedValue(mockNotifications as never);
      prismaMock.notification.count.mockResolvedValue(2);

      const request = createTestRequest("/api/notifications", withPatientId(patient.id));

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{
        notifications: unknown[];
        total: number;
      }>(response);
      expect(data.notifications).toHaveLength(2);
      expect(data.total).toBe(2);
    });

    it("filters by status when specified", async () => {
      const { patient } = initializeAuthenticatedUserMocks();

      prismaMock.notification.findMany.mockResolvedValue([
        { ...pendingNotification, recipients: [] },
      ] as never);
      prismaMock.notification.count.mockResolvedValue(1);

      const request = createTestRequest("/api/notifications", {
        searchParams: { patientId: patient.id, status: "PENDING" },
      });

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{ notifications: unknown[] }>(response);
      expect(data.notifications).toHaveLength(1);
    });

    it("supports pagination with limit and offset", async () => {
      const { patient } = initializeAuthenticatedUserMocks();

      prismaMock.notification.findMany.mockResolvedValue([]);
      prismaMock.notification.count.mockResolvedValue(50);

      const request = createTestRequest("/api/notifications", {
        searchParams: { patientId: patient.id, limit: "10", offset: "20" },
      });

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{
        limit: number;
        offset: number;
        total: number;
      }>(response);
      expect(data.limit).toBe(10);
      expect(data.offset).toBe(20);
    });
  });

  describe("POST /api/notifications", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/notifications", {
        method: "POST",
        body: {
          patientId: "patient-1",
          type: "GENERAL",
          title: "Test",
          body: "Test notification",
          recipientPhones: ["+1234567890"],
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(401);
    });

    it("returns 403 for user without premium features", async () => {
      const { patient } = initializeAuthenticatedUserMocks();

      // User doesn't have whatsappNotifications feature
      prismaMock.featureFlag.findUnique.mockResolvedValue(
        createMockFeatureFlags({ whatsappNotifications: false })
      );

      const request = createTestRequest("/api/notifications", {
        method: "POST",
        body: {
          patientId: patient.id,
          type: "GENERAL",
          title: "Test",
          body: "Test notification",
          recipientPhones: ["+1234567890"],
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(403);
      const data = await parseResponse<{ error: string }>(response);
      expect(data.error).toContain("premium");
    });

    it("returns 403 for viewer trying to create notification", async () => {
      initializeViewerUserMocks();

      prismaMock.userPatient.findUnique.mockResolvedValue(null);

      const request = createTestRequest("/api/notifications", {
        method: "POST",
        body: {
          patientId: "patient-1",
          type: "GENERAL",
          title: "Test",
          body: "Test notification",
          recipientPhones: ["+1234567890"],
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(403);
    });

    it("creates notification successfully for premium user", async () => {
      const { patient, user } = initializePremiumUserMocks();

      const newNotification = createMockNotification({
        id: "new-notif-1",
        patientId: patient.id,
        type: "GENERAL",
        title: "Test Notification",
        body: "This is a test notification body",
      });

      prismaMock.notification.create.mockResolvedValue({
        ...newNotification,
        recipients: [{ id: "rec-1", phoneNumber: "+1234567890", status: "PENDING" }],
      } as never);

      const request = createTestRequest("/api/notifications", {
        method: "POST",
        body: {
          patientId: patient.id,
          type: "GENERAL",
          title: "Test Notification",
          body: "This is a test notification body",
          recipientPhones: ["+1234567890"],
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{
        id: string;
        title: string;
        recipients: unknown[];
      }>(response);
      expect(data.title).toBe("Test Notification");
      expect(data.recipients).toHaveLength(1);
    });

    it("returns 400 for invalid input", async () => {
      initializePremiumUserMocks();

      const request = createTestRequest("/api/notifications", {
        method: "POST",
        body: {
          patientId: "patient-1",
          type: "INVALID_TYPE",
          title: "Test",
          body: "Test",
          recipientPhones: ["+1234567890"],
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(400);
    });

    it("creates scheduled notification", async () => {
      const { patient } = initializePremiumUserMocks();

      const scheduledTime = new Date(Date.now() + 60 * 60 * 1000);
      const newNotification = createMockNotification({
        id: "new-notif-2",
        patientId: patient.id,
        type: "ROUND_REMINDER",
        title: "Round Reminder",
        body: "Dr. Smith will be visiting soon",
        scheduledFor: scheduledTime,
      });

      prismaMock.notification.create.mockResolvedValue({
        ...newNotification,
        recipients: [{ id: "rec-1", phoneNumber: "+1234567890", status: "PENDING" }],
      } as never);

      const request = createTestRequest("/api/notifications", {
        method: "POST",
        body: {
          patientId: patient.id,
          type: "ROUND_REMINDER",
          title: "Round Reminder",
          body: "Dr. Smith will be visiting soon",
          scheduledFor: scheduledTime.toISOString(),
          recipientPhones: ["+1234567890"],
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
    });
  });
});
