import { describe, it, expect, beforeEach } from "vitest";
import { GET, POST } from "@/app/api/questions/route";
import {
  initializeAuthenticatedUserMocks,
  initializeUnauthenticatedMocks,
  initializeViewerUserMocks,
  initializeUserWithoutPatientAccess,
} from "../../helpers/mock-initializers";
import { prismaMock, createMockQuestion } from "../../__mocks__/prisma";
import { createTestRequest, parseResponse, withPatientId } from "../../helpers/test-client";
import { pendingQuestion, answeredQuestion, aiExtractedQuestion } from "../../fixtures/patients";

describe("/api/questions", () => {
  describe("GET /api/questions", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/questions", withPatientId("patient-1"));

      const response = await GET(request as never);

      expect(response.status).toBe(401);
    });

    it("returns 400 when patientId is missing", async () => {
      initializeAuthenticatedUserMocks();

      const request = createTestRequest("/api/questions");

      const response = await GET(request as never);

      expect(response.status).toBe(400);
      const data = await parseResponse<{ error: string }>(response);
      expect(data.error).toBe("Patient ID is required");
    });

    it("returns 403 when user has no access to patient", async () => {
      initializeUserWithoutPatientAccess();

      const request = createTestRequest("/api/questions", withPatientId("patient-1"));

      const response = await GET(request as never);

      expect(response.status).toBe(403);
    });

    it("returns all questions for authorized user", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const mockQuestions = [
        {
          ...pendingQuestion,
          createdBy: { id: user.id, name: user.name, image: null },
          answeredBy: null,
        },
        {
          ...answeredQuestion,
          createdBy: { id: user.id, name: user.name, image: null },
          answeredBy: { id: user.id, name: user.name },
        },
        {
          ...aiExtractedQuestion,
          createdBy: { id: user.id, name: user.name, image: null },
          answeredBy: null,
        },
      ];

      prismaMock.question.findMany.mockResolvedValue(mockQuestions as never);

      const request = createTestRequest("/api/questions", withPatientId(patient.id));

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{ questions: unknown[] }>(response);
      expect(data.questions).toHaveLength(3);
    });

    it("filters by status when specified", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const mockQuestions = [
        {
          ...pendingQuestion,
          createdBy: { id: user.id, name: user.name, image: null },
          answeredBy: null,
        },
      ];

      prismaMock.question.findMany.mockResolvedValue(mockQuestions as never);

      const request = createTestRequest("/api/questions", {
        searchParams: { patientId: patient.id, status: "PENDING" },
      });

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{ questions: unknown[] }>(response);
      expect(data.questions).toHaveLength(1);
    });

    it("returns answered questions when filtering by ANSWERED status", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const mockQuestions = [
        {
          ...answeredQuestion,
          createdBy: { id: user.id, name: user.name, image: null },
          answeredBy: { id: user.id, name: user.name },
        },
      ];

      prismaMock.question.findMany.mockResolvedValue(mockQuestions as never);

      const request = createTestRequest("/api/questions", {
        searchParams: { patientId: patient.id, status: "ANSWERED" },
      });

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{
        questions: Array<{ status: string; answer: string | null }>;
      }>(response);
      expect(data.questions).toHaveLength(1);
      expect(data.questions[0].status).toBe("ANSWERED");
      expect(data.questions[0].answer).toBeTruthy();
    });
  });

  describe("POST /api/questions", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/questions", {
        method: "POST",
        body: {
          patientId: "patient-1",
          content: "What is the treatment plan?",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(401);
    });

    it("returns 400 for invalid input", async () => {
      initializeAuthenticatedUserMocks();

      const request = createTestRequest("/api/questions", {
        method: "POST",
        body: {
          patientId: "patient-1",
          content: "", // Empty content
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(400);
    });

    it("returns 403 for viewer trying to create question", async () => {
      initializeViewerUserMocks();

      prismaMock.userPatient.findUnique.mockResolvedValue(null);

      const request = createTestRequest("/api/questions", {
        method: "POST",
        body: {
          patientId: "patient-1",
          content: "What is the treatment plan?",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(403);
    });

    it("creates question with default priority", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const newQuestion = createMockQuestion({
        id: "new-question-1",
        patientId: patient.id,
        content: "What medications will be prescribed?",
        priority: "MEDIUM",
        status: "PENDING",
        createdById: user.id,
      });

      prismaMock.question.create.mockResolvedValue({
        ...newQuestion,
        createdBy: { id: user.id, name: user.name, image: null },
      } as never);

      const request = createTestRequest("/api/questions", {
        method: "POST",
        body: {
          patientId: patient.id,
          content: "What medications will be prescribed?",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{
        id: string;
        content: string;
        priority: string;
        status: string;
      }>(response);
      expect(data.content).toBe("What medications will be prescribed?");
      expect(data.priority).toBe("MEDIUM");
      expect(data.status).toBe("PENDING");
    });

    it("creates question with HIGH priority", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const newQuestion = createMockQuestion({
        id: "new-question-2",
        patientId: patient.id,
        content: "What are the risks of the surgery?",
        priority: "HIGH",
        status: "PENDING",
        createdById: user.id,
      });

      prismaMock.question.create.mockResolvedValue({
        ...newQuestion,
        createdBy: { id: user.id, name: user.name, image: null },
      } as never);

      const request = createTestRequest("/api/questions", {
        method: "POST",
        body: {
          patientId: patient.id,
          content: "What are the risks of the surgery?",
          priority: "HIGH",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{ priority: string }>(response);
      expect(data.priority).toBe("HIGH");
    });

    it("creates question with LOW priority", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const newQuestion = createMockQuestion({
        id: "new-question-3",
        patientId: patient.id,
        content: "Can visitors bring flowers?",
        priority: "LOW",
        status: "PENDING",
        createdById: user.id,
      });

      prismaMock.question.create.mockResolvedValue({
        ...newQuestion,
        createdBy: { id: user.id, name: user.name, image: null },
      } as never);

      const request = createTestRequest("/api/questions", {
        method: "POST",
        body: {
          patientId: patient.id,
          content: "Can visitors bring flowers?",
          priority: "LOW",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{ priority: string }>(response);
      expect(data.priority).toBe("LOW");
    });

    it("creates question with category", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const newQuestion = createMockQuestion({
        id: "new-question-4",
        patientId: patient.id,
        content: "What diet should be followed?",
        category: "Nutrition",
        priority: "MEDIUM",
        status: "PENDING",
        createdById: user.id,
      });

      prismaMock.question.create.mockResolvedValue({
        ...newQuestion,
        createdBy: { id: user.id, name: user.name, image: null },
      } as never);

      const request = createTestRequest("/api/questions", {
        method: "POST",
        body: {
          patientId: patient.id,
          content: "What diet should be followed?",
          category: "Nutrition",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{ category: string }>(response);
      expect(data.category).toBe("Nutrition");
    });
  });
});
