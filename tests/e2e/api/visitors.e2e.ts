import { describe, it, expect, beforeEach } from "vitest";
import { GET, POST } from "@/app/api/visitors/route";
import {
  initializeAuthenticatedUserMocks,
  initializeUnauthenticatedMocks,
  initializeViewerUserMocks,
  initializeUserWithoutPatientAccess,
} from "../../helpers/mock-initializers";
import { prismaMock, createMockVisitor } from "../../__mocks__/prisma";
import { createTestRequest, parseResponse, withPatientId } from "../../helpers/test-client";
import { currentVisitor, pastVisitor } from "../../fixtures/patients";

describe("/api/visitors", () => {
  describe("GET /api/visitors", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/visitors", withPatientId("patient-1"));

      const response = await GET(request as never);

      expect(response.status).toBe(401);
    });

    it("returns 400 when patientId is missing", async () => {
      initializeAuthenticatedUserMocks();

      const request = createTestRequest("/api/visitors");

      const response = await GET(request as never);

      expect(response.status).toBe(400);
      const data = await parseResponse<{ error: string }>(response);
      expect(data.error).toBe("Patient ID is required");
    });

    it("returns 403 when user has no access to patient", async () => {
      initializeUserWithoutPatientAccess();

      const request = createTestRequest("/api/visitors", withPatientId("patient-1"));

      const response = await GET(request as never);

      expect(response.status).toBe(403);
    });

    it("returns visitors for authorized user", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const mockVisitors = [
        { ...currentVisitor, loggedByUser: { id: user.id, name: user.name } },
        { ...pastVisitor, loggedByUser: { id: user.id, name: user.name } },
      ];

      prismaMock.visitor.findMany.mockResolvedValue(mockVisitors as never);

      const request = createTestRequest("/api/visitors", withPatientId(patient.id));

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{ visitors: unknown[] }>(response);
      expect(data.visitors).toHaveLength(2);
    });

    it("respects limit parameter", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const mockVisitors = [
        { ...currentVisitor, loggedByUser: { id: user.id, name: user.name } },
      ];

      prismaMock.visitor.findMany.mockResolvedValue(mockVisitors as never);

      const request = createTestRequest("/api/visitors", {
        searchParams: { patientId: patient.id, limit: "10" },
      });

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{ visitors: unknown[] }>(response);
      expect(data.visitors).toHaveLength(1);
    });
  });

  describe("POST /api/visitors", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/visitors", {
        method: "POST",
        body: {
          patientId: "patient-1",
          name: "John Doe",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(401);
    });

    it("returns 400 for invalid input", async () => {
      initializeAuthenticatedUserMocks();

      const request = createTestRequest("/api/visitors", {
        method: "POST",
        body: {
          patientId: "patient-1",
          name: "", // Empty name
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(400);
    });

    it("returns 403 for viewer trying to log visitor", async () => {
      initializeViewerUserMocks();

      prismaMock.userPatient.findUnique.mockResolvedValue(null);

      const request = createTestRequest("/api/visitors", {
        method: "POST",
        body: {
          patientId: "patient-1",
          name: "Jane Smith",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(403);
    });

    it("logs visitor successfully", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const newVisitor = createMockVisitor({
        id: "new-visitor-1",
        patientId: patient.id,
        name: "Mary Johnson",
        relationship: "Sister",
        loggedBy: user.id,
      });

      prismaMock.visitor.create.mockResolvedValue({
        ...newVisitor,
        loggedByUser: { id: user.id, name: user.name },
      } as never);

      const request = createTestRequest("/api/visitors", {
        method: "POST",
        body: {
          patientId: patient.id,
          name: "Mary Johnson",
          relationship: "Sister",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{
        id: string;
        name: string;
        relationship: string;
      }>(response);
      expect(data.name).toBe("Mary Johnson");
      expect(data.relationship).toBe("Sister");
    });

    it("logs visitor with notes", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const newVisitor = createMockVisitor({
        id: "new-visitor-2",
        patientId: patient.id,
        name: "Bob Wilson",
        notes: "Brought homemade soup",
        loggedBy: user.id,
      });

      prismaMock.visitor.create.mockResolvedValue({
        ...newVisitor,
        loggedByUser: { id: user.id, name: user.name },
      } as never);

      const request = createTestRequest("/api/visitors", {
        method: "POST",
        body: {
          patientId: patient.id,
          name: "Bob Wilson",
          notes: "Brought homemade soup",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{ notes: string }>(response);
      expect(data.notes).toBe("Brought homemade soup");
    });

    it("logs visitor with custom visitedAt time", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const customTime = new Date("2024-01-15T14:30:00Z");
      const newVisitor = createMockVisitor({
        id: "new-visitor-3",
        patientId: patient.id,
        name: "Tom Brown",
        visitedAt: customTime,
        loggedBy: user.id,
      });

      prismaMock.visitor.create.mockResolvedValue({
        ...newVisitor,
        loggedByUser: { id: user.id, name: user.name },
      } as never);

      const request = createTestRequest("/api/visitors", {
        method: "POST",
        body: {
          patientId: patient.id,
          name: "Tom Brown",
          visitedAt: customTime.toISOString(),
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
    });

    it("logs visitor without relationship", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const newVisitor = createMockVisitor({
        id: "new-visitor-4",
        patientId: patient.id,
        name: "Anonymous Visitor",
        relationship: null,
        loggedBy: user.id,
      });

      prismaMock.visitor.create.mockResolvedValue({
        ...newVisitor,
        loggedByUser: { id: user.id, name: user.name },
      } as never);

      const request = createTestRequest("/api/visitors", {
        method: "POST",
        body: {
          patientId: patient.id,
          name: "Anonymous Visitor",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{ relationship: null }>(response);
      expect(data.relationship).toBeNull();
    });
  });
});
