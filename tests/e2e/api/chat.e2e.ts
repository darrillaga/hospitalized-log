import { describe, it, expect, beforeEach, vi } from "vitest";
import { POST } from "@/app/api/chat/route";
import {
  initializeAuthenticatedUserMocks,
  initializeUnauthenticatedMocks,
  initializeUserWithoutPatientAccess,
  initializePremiumUserMocks,
  initializeAIEnabledUserMocks,
} from "../../helpers/mock-initializers";
import { prismaMock, createMockPatient } from "../../__mocks__/prisma";
import { createTestRequest, parseResponse } from "../../helpers/test-client";

// Extracted mock functions for assertion (hoisted so vi.mock factory can reference them)
const {
  mockGenerateChatCompletion,
  mockAnswerPatientQuestion,
  mockEvaluateMcpActions,
  mockGetOpenAIClient,
} = vi.hoisted(() => ({
  mockGenerateChatCompletion: vi.fn(),
  mockAnswerPatientQuestion: vi.fn(),
  mockEvaluateMcpActions: vi.fn(),
  mockGetOpenAIClient: vi.fn(),
}));

vi.mock("@/lib/ai/openai", () => ({
  generateChatCompletion: mockGenerateChatCompletion,
  getOpenAIClient: mockGetOpenAIClient,
  answerPatientQuestion: mockAnswerPatientQuestion,
  evaluateMcpActions: mockEvaluateMcpActions,
}));

function setupPatientContextMocks(patientId = "patient-1") {
  prismaMock.patient.findUnique.mockResolvedValue(
    createMockPatient({ id: patientId })
  );
  prismaMock.note.findMany.mockResolvedValue([
    {
      id: "note-1",
      content: "Patient feeling better today",
      type: "TEXT",
      createdAt: new Date(),
      patientId,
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
      patientId,
      recordedBy: "user-1",
    },
  ]);
  prismaMock.medication.findMany.mockResolvedValue([
    {
      id: "med-1",
      name: "Aspirin",
      dosage: "100mg",
      frequency: "Once daily",
      patientId,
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
      patientId,
      completedAt: new Date(),
      createdById: "user-1",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]);
}

function setupEmptyPatientContextMocks() {
  prismaMock.patient.findUnique.mockResolvedValue(null);
  prismaMock.note.findMany.mockResolvedValue([]);
  prismaMock.vitalSign.findMany.mockResolvedValue([]);
  prismaMock.medication.findMany.mockResolvedValue([]);
  prismaMock.medicalRound.findMany.mockResolvedValue([]);
}

describe("/api/chat", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default mock implementations
    mockGenerateChatCompletion.mockResolvedValue("question");
    mockGetOpenAIClient.mockReturnValue({});
    mockAnswerPatientQuestion.mockResolvedValue({
      answer: "Based on the patient's records, they are recovering well.",
      citations: [{ contextIndex: 0, quote: "Patient feeling better" }],
      confidence: "high",
    });
    mockEvaluateMcpActions.mockResolvedValue([
      {
        tool: "create_note",
        input: { content: "Test note", patientId: "patient-1" },
        description: 'Crear nota: "Test note..."',
        reasoning: "El usuario solicitó una acción.",
      },
    ]);
  });

  // ── Auth ────────────────────────────────────────────────────────────
  describe("Authentication", () => {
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
  });

  // ── Validation ──────────────────────────────────────────────────────
  describe("Validation", () => {
    it("returns 400 for empty question", async () => {
      initializePremiumUserMocks();

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          patientId: "patient-1",
          question: "",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(400);
    });

    it("returns 400 for missing patientId", async () => {
      initializePremiumUserMocks();

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          question: "How is the patient doing?",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(400);
    });

    it("returns 400 for question exceeding 1000 chars", async () => {
      initializePremiumUserMocks();

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          patientId: "patient-1",
          question: "a".repeat(1001),
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(400);
    });
  });

  // ── Feature flags ──────────────────────────────────────────────────
  describe("Feature flags", () => {
    it("returns 403 when aiChat is disabled (free user)", async () => {
      // initializeAuthenticatedUserMocks sets aiChat: false by default
      initializeAuthenticatedUserMocks();
      setupPatientContextMocks();

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          patientId: "patient-1",
          question: "How is the patient doing?",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(403);
      const data = await parseResponse<{ error: string }>(response);
      expect(data.error).toBe("AI Chat is not enabled for this account");
    });

    it("returns 200 when aiChat is enabled (premium user)", async () => {
      initializePremiumUserMocks();
      setupPatientContextMocks();

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          patientId: "patient-1",
          question: "How is the patient doing?",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(200);
    });

    it("returns 200 when aiChat is enabled (AI-enabled free user)", async () => {
      initializeAIEnabledUserMocks();
      setupPatientContextMocks();

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          patientId: "patient-1",
          question: "How is the patient doing?",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(200);
    });
  });

  // ── Question flow ──────────────────────────────────────────────────
  describe("Question flow", () => {
    it("returns answer with type, citations, and confidence", async () => {
      initializePremiumUserMocks();
      setupPatientContextMocks();

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          patientId: "patient-1",
          question: "How is the patient doing?",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{
        type: string;
        answer: string;
        citations: Array<{ contextIndex: number; quote: string }>;
        confidence: string;
      }>(response);
      expect(data.type).toBe("answer");
      expect(data.answer).toBeDefined();
      expect(data.citations).toBeDefined();
      expect(Array.isArray(data.citations)).toBe(true);
      expect(data.confidence).toBe("high");
    });

    it("does not call AI before authentication", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          patientId: "patient-1",
          question: "How is the patient doing?",
        },
      });

      await POST(request as never);

      expect(mockGenerateChatCompletion).not.toHaveBeenCalled();
      expect(mockAnswerPatientQuestion).not.toHaveBeenCalled();
      expect(mockEvaluateMcpActions).not.toHaveBeenCalled();
    });
  });

  // ── Action flow ────────────────────────────────────────────────────
  describe("Action flow", () => {
    it("returns actions array when intent is action", async () => {
      initializePremiumUserMocks();
      setupPatientContextMocks();

      // Make classifyIntent return "action"
      mockGenerateChatCompletion.mockResolvedValue("action");

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          patientId: "patient-1",
          question: "Registra una nota: el paciente se siente mejor",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{
        type: string;
        actions: Array<{ tool: string; description: string }>;
      }>(response);
      expect(data.type).toBe("actions");
      expect(data.actions).toBeDefined();
      expect(Array.isArray(data.actions)).toBe(true);
      expect(data.actions.length).toBeGreaterThan(0);
      expect(data.actions[0].tool).toBe("create_note");
    });
  });

  // ── Common questions ───────────────────────────────────────────────
  describe("Common questions", () => {
    it("answers medication question from DB without calling AI", async () => {
      initializePremiumUserMocks();

      // Setup medication data for common question handler
      prismaMock.medication.findMany.mockResolvedValue([
        {
          id: "med-1",
          name: "Aspirin",
          dosage: "100mg",
          frequency: "Once daily",
          patientId: "patient-1",
          startDate: new Date(),
          endDate: null,
          active: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          patientId: "patient-1",
          question: "¿Cuáles son los medicamentos actuales?",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{
        type: string;
        answer: string;
        confidence: string;
      }>(response);
      expect(data.type).toBe("answer");
      expect(data.answer).toContain("Aspirin");
      expect(data.confidence).toBe("high");

      // answerPatientQuestion should NOT have been called (answered from DB)
      expect(mockAnswerPatientQuestion).not.toHaveBeenCalled();
    });
  });

  // ── Error handling ─────────────────────────────────────────────────
  describe("Error handling", () => {
    it("returns 500 when AI returns null", async () => {
      initializePremiumUserMocks();
      setupPatientContextMocks();

      // Make answerPatientQuestion return null
      mockAnswerPatientQuestion.mockResolvedValue(null);

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          patientId: "patient-1",
          question: "How is the patient doing?",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(500);
    });
  });

  // ── Edge cases ─────────────────────────────────────────────────────
  describe("Edge cases", () => {
    it("handles empty patient context gracefully", async () => {
      initializePremiumUserMocks();
      setupEmptyPatientContextMocks();

      // answerPatientQuestion gets empty context and returns insufficient
      mockAnswerPatientQuestion.mockResolvedValue({
        answer:
          "No tengo suficiente información registrada para responder esta pregunta.",
        citations: [],
        confidence: "insufficient",
      });

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          patientId: "patient-1",
          question: "What is the current status?",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{
        type: string;
        confidence: string;
      }>(response);
      expect(data.type).toBe("answer");
      expect(data.confidence).toBe("insufficient");
    });

    it("handles question at max length (1000 chars)", async () => {
      initializePremiumUserMocks();
      setupPatientContextMocks();

      const request = createTestRequest("/api/chat", {
        method: "POST",
        body: {
          patientId: "patient-1",
          question: "a".repeat(1000),
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(200);
    });
  });
});
