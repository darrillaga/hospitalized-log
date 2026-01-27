import { describe, it, expect, beforeEach, vi } from "vitest";
import { POST } from "@/app/api/recap/route";
import {
  initializeAuthenticatedUserMocks,
  initializeUnauthenticatedMocks,
  initializeUserWithoutPatientAccess,
} from "../../helpers/mock-initializers";
import { prismaMock } from "../../__mocks__/prisma";
import { createTestRequest, parseResponse } from "../../helpers/test-client";

// Mock the AI module
vi.mock("@/lib/ai/openai", () => ({
  generateDailyRecap: vi
    .fn()
    .mockResolvedValue(
      "Today was a productive day for the patient. Blood pressure was stable at 120/80. Dr. Smith visited for a routine checkup. One visitor came by in the afternoon."
    ),
}));

describe("/api/recap", () => {
  describe("POST /api/recap", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/recap", {
        method: "POST",
        body: {
          patientId: "patient-1",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(401);
    });

    it("returns 400 for invalid input", async () => {
      initializeAuthenticatedUserMocks();

      const request = createTestRequest("/api/recap", {
        method: "POST",
        body: {
          // Missing patientId
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(400);
    });

    it("returns 403 when user has no access to patient", async () => {
      initializeUserWithoutPatientAccess();

      const request = createTestRequest("/api/recap", {
        method: "POST",
        body: {
          patientId: "patient-1",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(403);
    });

    it("generates recap successfully for authorized user", async () => {
      const { patient } = initializeAuthenticatedUserMocks();

      // Mock events for the day
      prismaMock.note.findMany.mockResolvedValue([
        {
          id: "note-1",
          content: "Patient resting well",
          type: "TEXT",
          createdAt: new Date(),
          patientId: patient.id,
          authorId: "user-1",
          audioUrl: null,
          updatedAt: new Date(),
        },
      ]);
      prismaMock.vitalSign.findMany.mockResolvedValue([
        {
          id: "vital-1",
          type: "BLOOD_PRESSURE",
          value: "120/80",
          unit: "mmHg",
          recordedAt: new Date(),
          patientId: patient.id,
          recordedBy: "user-1",
          notes: null,
        },
      ]);
      prismaMock.medicationLog.findMany.mockResolvedValue([
        {
          id: "log-1",
          medicationId: "med-1",
          administeredBy: "user-1",
          administeredAt: new Date(),
          notes: null,
          medication: { name: "Aspirin", dosage: "100mg" },
        },
      ] as never);
      prismaMock.visitor.findMany.mockResolvedValue([
        {
          id: "visitor-1",
          name: "Jane",
          relationship: "Daughter",
          visitedAt: new Date(),
          leftAt: null,
          patientId: patient.id,
          notes: null,
          loggedBy: "user-1",
        },
      ]);
      prismaMock.medicalRound.findMany.mockResolvedValue([
        {
          id: "round-1",
          doctorName: "Dr. Smith",
          specialty: "General",
          notes: "Routine checkup",
          scheduledAt: new Date(),
          completedAt: new Date(),
          patientId: patient.id,
          createdById: "user-1",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);

      const request = createTestRequest("/api/recap", {
        method: "POST",
        body: {
          patientId: patient.id,
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{
        recap: string;
        eventCount: number;
        date: string;
      }>(response);
      expect(data.recap).toBeDefined();
      expect(data.eventCount).toBe(5);
      expect(data.date).toBeDefined();
    });

    it("returns message when no events for the date", async () => {
      const { patient } = initializeAuthenticatedUserMocks();

      // No events
      prismaMock.note.findMany.mockResolvedValue([]);
      prismaMock.vitalSign.findMany.mockResolvedValue([]);
      prismaMock.medicationLog.findMany.mockResolvedValue([]);
      prismaMock.visitor.findMany.mockResolvedValue([]);
      prismaMock.medicalRound.findMany.mockResolvedValue([]);

      const request = createTestRequest("/api/recap", {
        method: "POST",
        body: {
          patientId: patient.id,
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{
        recap: null;
        message: string;
        date: string;
      }>(response);
      expect(data.recap).toBeNull();
      expect(data.message).toBe("No hay eventos para esta fecha");
    });

    it("generates recap for specific date", async () => {
      const { patient } = initializeAuthenticatedUserMocks();

      const targetDate = "2024-01-15";

      prismaMock.note.findMany.mockResolvedValue([
        {
          id: "note-1",
          content: "Historical note",
          type: "TEXT",
          createdAt: new Date(targetDate),
          patientId: patient.id,
          authorId: "user-1",
          audioUrl: null,
          updatedAt: new Date(targetDate),
        },
      ]);
      prismaMock.vitalSign.findMany.mockResolvedValue([]);
      prismaMock.medicationLog.findMany.mockResolvedValue([]);
      prismaMock.visitor.findMany.mockResolvedValue([]);
      prismaMock.medicalRound.findMany.mockResolvedValue([]);

      const request = createTestRequest("/api/recap", {
        method: "POST",
        body: {
          patientId: patient.id,
          date: targetDate,
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{
        recap: string;
        eventCount: number;
        date: string;
      }>(response);
      expect(data.recap).toBeDefined();
      expect(data.eventCount).toBe(1);
    });
  });
});
