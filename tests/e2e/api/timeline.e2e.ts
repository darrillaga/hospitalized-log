import { describe, it, expect, beforeEach } from "vitest";
import { GET } from "@/app/api/timeline/route";
import {
  initializeAuthenticatedUserMocks,
  initializeUnauthenticatedMocks,
  initializeUserWithoutPatientAccess,
} from "../../helpers/mock-initializers";
import { prismaMock } from "../../__mocks__/prisma";
import {
  createTestRequest,
  parseResponse,
  withPatientId,
  withPagination,
} from "../../helpers/test-client";
import {
  textNote,
  completedRound,
  medicationLog,
  bloodPressureVital,
  currentVisitor,
  pendingQuestion,
} from "../../fixtures/patients";

describe("/api/timeline", () => {
  describe("GET /api/timeline", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/timeline", withPatientId("patient-1"));

      const response = await GET(request as never);

      expect(response.status).toBe(401);
    });

    it("returns 400 when patientId is missing", async () => {
      initializeAuthenticatedUserMocks();

      const request = createTestRequest("/api/timeline");

      const response = await GET(request as never);

      expect(response.status).toBe(400);
      const data = await parseResponse<{ error: string }>(response);
      expect(data.error).toBe("patientId is required");
    });

    it("returns 403 when user has no access to patient", async () => {
      initializeUserWithoutPatientAccess();

      const request = createTestRequest("/api/timeline", withPatientId("patient-1"));

      const response = await GET(request as never);

      expect(response.status).toBe(403);
    });

    it("returns unified timeline of all event types", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      // Mock all event types
      prismaMock.note.findMany.mockResolvedValue([
        { ...textNote, author: { name: user.name, image: null } },
      ] as never);
      prismaMock.medicalRound.findMany.mockResolvedValue([
        { ...completedRound, createdBy: { name: user.name, image: null } },
      ] as never);
      prismaMock.medicationLog.findMany.mockResolvedValue([
        {
          ...medicationLog,
          medication: { name: "Aspirin", dosage: "100mg", frequency: "Daily" },
          administeredByUser: { name: user.name, image: null },
        },
      ] as never);
      prismaMock.vitalSign.findMany.mockResolvedValue([
        { ...bloodPressureVital, recordedByUser: { name: user.name, image: null } },
      ] as never);
      prismaMock.visitor.findMany.mockResolvedValue([
        { ...currentVisitor, loggedByUser: { name: user.name, image: null } },
      ] as never);
      prismaMock.question.findMany.mockResolvedValue([
        { ...pendingQuestion, createdBy: { name: user.name, image: null } },
      ] as never);

      const request = createTestRequest("/api/timeline", withPatientId(patient.id));

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{
        events: Array<{ type: string }>;
        pagination: { total: number };
      }>(response);
      expect(data.events).toHaveLength(6);
      expect(data.pagination.total).toBe(6);

      // Check that all event types are present
      const types = data.events.map((e) => e.type);
      expect(types).toContain("note");
      expect(types).toContain("round");
      expect(types).toContain("medication");
      expect(types).toContain("vital");
      expect(types).toContain("visitor");
      expect(types).toContain("question");
    });

    it("filters by event type when specified", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      prismaMock.note.findMany.mockResolvedValue([
        { ...textNote, author: { name: user.name, image: null } },
      ] as never);
      prismaMock.medicalRound.findMany.mockResolvedValue([]);
      prismaMock.medicationLog.findMany.mockResolvedValue([]);
      prismaMock.vitalSign.findMany.mockResolvedValue([]);
      prismaMock.visitor.findMany.mockResolvedValue([]);
      prismaMock.question.findMany.mockResolvedValue([]);

      const request = createTestRequest("/api/timeline", {
        searchParams: { patientId: patient.id, type: "note" },
      });

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{
        events: Array<{ type: string }>;
      }>(response);
      expect(data.events.every((e) => e.type === "note")).toBe(true);
    });

    it("supports pagination", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      // Create multiple notes
      const manyNotes = Array(20)
        .fill(null)
        .map((_, i) => ({
          ...textNote,
          id: `note-${i}`,
          createdAt: new Date(Date.now() - i * 1000),
          author: { name: user.name, image: null },
        }));

      prismaMock.note.findMany.mockResolvedValue(manyNotes as never);
      prismaMock.medicalRound.findMany.mockResolvedValue([]);
      prismaMock.medicationLog.findMany.mockResolvedValue([]);
      prismaMock.vitalSign.findMany.mockResolvedValue([]);
      prismaMock.visitor.findMany.mockResolvedValue([]);
      prismaMock.question.findMany.mockResolvedValue([]);

      const request = createTestRequest(
        "/api/timeline",
        withPatientId(patient.id, withPagination(1, 10))
      );

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{
        events: unknown[];
        pagination: { page: number; limit: number; total: number; totalPages: number };
      }>(response);
      expect(data.events).toHaveLength(10);
      expect(data.pagination.total).toBe(20);
      expect(data.pagination.totalPages).toBe(2);
    });

    it("returns events sorted by timestamp descending", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const olderDate = new Date(Date.now() - 60000);
      const newerDate = new Date();

      prismaMock.note.findMany.mockResolvedValue([
        {
          ...textNote,
          id: "older-note",
          createdAt: olderDate,
          author: { name: user.name, image: null },
        },
        {
          ...textNote,
          id: "newer-note",
          createdAt: newerDate,
          author: { name: user.name, image: null },
        },
      ] as never);
      prismaMock.medicalRound.findMany.mockResolvedValue([]);
      prismaMock.medicationLog.findMany.mockResolvedValue([]);
      prismaMock.vitalSign.findMany.mockResolvedValue([]);
      prismaMock.visitor.findMany.mockResolvedValue([]);
      prismaMock.question.findMany.mockResolvedValue([]);

      const request = createTestRequest("/api/timeline", withPatientId(patient.id));

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{
        events: Array<{ id: string; timestamp: string }>;
      }>(response);
      expect(data.events[0].id).toBe("newer-note");
      expect(data.events[1].id).toBe("older-note");
    });

    it("returns empty events array when no data exists", async () => {
      const { patient } = initializeAuthenticatedUserMocks();

      prismaMock.note.findMany.mockResolvedValue([]);
      prismaMock.medicalRound.findMany.mockResolvedValue([]);
      prismaMock.medicationLog.findMany.mockResolvedValue([]);
      prismaMock.vitalSign.findMany.mockResolvedValue([]);
      prismaMock.visitor.findMany.mockResolvedValue([]);
      prismaMock.question.findMany.mockResolvedValue([]);

      const request = createTestRequest("/api/timeline", withPatientId(patient.id));

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{
        events: unknown[];
        pagination: { total: number };
      }>(response);
      expect(data.events).toHaveLength(0);
      expect(data.pagination.total).toBe(0);
    });
  });
});
