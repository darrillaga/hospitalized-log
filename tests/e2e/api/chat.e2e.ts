import { describe, it, expect, beforeEach, vi } from "vitest";
import { POST } from "@/app/api/chat/route";
import {
  initializeAuthenticatedUserMocks,
  initializeUnauthenticatedMocks,
  initializeUserWithoutPatientAccess,
  initializePremiumUserMocks,
} from "../../helpers/mock-initializers";
import { prismaMock } from "../../__mocks__/prisma";
import { createTestRequest, parseResponse } from "../../helpers/test-client";

// Mock the AI module
vi.mock("@/lib/ai/openai", () => ({
  generateChatCompletion: vi.fn().mockResolvedValue("question"),
  getOpenAIClient: vi.fn().mockReturnValue({}),
  answerPatientQuestion: vi.fn().mockResolvedValue({
    answer: "Based on the patient's records, they are recovering well.",
    confidence: "high",
    sources: ["notes", "vitals"],
  }),
}));

describe("/api/chat", () => {
  describe("POST /api/chat", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          patientId: "patient-1",
          question: "How is the patient doing?",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(401);
    });

    it("returns 400 for invalid input", async () => {
      initializeAuthenticatedUserMocks();

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          patientId: "patient-1",
          question: "", // Empty question
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(400);
    });

    it("returns 403 when user has no access to patient", async () => {
      initializeUserWithoutPatientAccess();

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          patientId: "patient-1",
          question: "How is the patient doing?",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(403);
    });

    it("answers question successfully for authorized user", async () => {
      const { patient } = initializeAuthenticatedUserMocks();

      // Setup context data mocks
      prismaMock.note.findMany.mockResolvedValue([
        {
          id: "note-1",
          content: "Patient feeling better today",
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
          notes: null,
          recordedAt: new Date(),
          patientId: patient.id,
          recordedBy: "user-1",
        },
      ]);
      prismaMock.medication.findMany.mockResolvedValue([
        {
          id: "med-1",
          name: "Aspirin",
          dosage: "100mg",
          frequency: "Once daily",
          patientId: patient.id,
          startDate: new Date(),
          endDate: null,
          active: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);
      prismaMock.medicalRound.findMany.mockResolvedValue([
        {
          id: "round-1",
          doctorName: "Dr. Smith",
          specialty: "Cardiology",
          notes: "Patient stable",
          scheduledAt: new Date(),
          patientId: patient.id,
          completedAt: new Date(),
          createdById: "user-1",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          patientId: patient.id,
          question: "How is the patient doing?",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{ answer: string }>(response);
      expect(data.answer).toBeDefined();
    });

    it("handles empty context gracefully", async () => {
      const { patient } = initializeAuthenticatedUserMocks();

      // Empty context
      prismaMock.note.findMany.mockResolvedValue([]);
      prismaMock.vitalSign.findMany.mockResolvedValue([]);
      prismaMock.medication.findMany.mockResolvedValue([]);
      prismaMock.medicalRound.findMany.mockResolvedValue([]);

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          patientId: patient.id,
          question: "What is the current status?",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(200);
    });

    it("handles question at max length", async () => {
      const { patient } = initializeAuthenticatedUserMocks();

      prismaMock.note.findMany.mockResolvedValue([]);
      prismaMock.vitalSign.findMany.mockResolvedValue([]);
      prismaMock.medication.findMany.mockResolvedValue([]);
      prismaMock.medicalRound.findMany.mockResolvedValue([]);

      const longQuestion = "a".repeat(1000); // Max allowed length

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          patientId: patient.id,
          question: longQuestion,
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(200);
    });

    it("returns 400 for question exceeding max length", async () => {
      initializeAuthenticatedUserMocks();

      const tooLongQuestion = "a".repeat(1001); // Exceeds max length

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          patientId: "patient-1",
          question: tooLongQuestion,
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(400);
    });
  });
});
