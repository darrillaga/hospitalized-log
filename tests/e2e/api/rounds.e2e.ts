import { describe, it, expect, beforeEach } from "vitest";
import { GET, POST } from "@/app/api/rounds/route";
import {
  initializeAuthenticatedUserMocks,
  initializeUnauthenticatedMocks,
  initializeViewerUserMocks,
  initializeUserWithoutPatientAccess,
} from "../../helpers/mock-initializers";
import { prismaMock, createMockMedicalRound } from "../../__mocks__/prisma";
import { createTestRequest, parseResponse, withPatientId } from "../../helpers/test-client";
import { completedRound, scheduledRound } from "../../fixtures/patients";

describe("/api/rounds", () => {
  describe("GET /api/rounds", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/rounds", withPatientId("patient-1"));

      const response = await GET(request as never);

      expect(response.status).toBe(401);
    });

    it("returns 400 when patientId is missing", async () => {
      initializeAuthenticatedUserMocks();

      const request = createTestRequest("/api/rounds");

      const response = await GET(request as never);

      expect(response.status).toBe(400);
      const data = await parseResponse<{ error: string }>(response);
      expect(data.error).toBe("Patient ID is required");
    });

    it("returns 403 when user has no access to patient", async () => {
      initializeUserWithoutPatientAccess();

      const request = createTestRequest("/api/rounds", withPatientId("patient-1"));

      const response = await GET(request as never);

      expect(response.status).toBe(403);
    });

    it("returns all rounds for authorized user", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const mockRounds = [
        { ...completedRound, createdBy: { id: user.id, name: user.name, image: null } },
        { ...scheduledRound, createdBy: { id: user.id, name: user.name, image: null } },
      ];

      prismaMock.medicalRound.findMany.mockResolvedValue(mockRounds as never);

      const request = createTestRequest("/api/rounds", withPatientId(patient.id));

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{ rounds: unknown[] }>(response);
      expect(data.rounds).toHaveLength(2);
    });

    it("filters to past rounds when type=past", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const mockRounds = [
        { ...completedRound, createdBy: { id: user.id, name: user.name, image: null } },
      ];

      prismaMock.medicalRound.findMany.mockResolvedValue(mockRounds as never);

      const request = createTestRequest("/api/rounds", {
        searchParams: { patientId: patient.id, type: "past" },
      });

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{ rounds: unknown[] }>(response);
      expect(data.rounds).toHaveLength(1);
    });

    it("filters to scheduled rounds when type=scheduled", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const mockRounds = [
        { ...scheduledRound, createdBy: { id: user.id, name: user.name, image: null } },
      ];

      prismaMock.medicalRound.findMany.mockResolvedValue(mockRounds as never);

      const request = createTestRequest("/api/rounds", {
        searchParams: { patientId: patient.id, type: "scheduled" },
      });

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{ rounds: unknown[] }>(response);
      expect(data.rounds).toHaveLength(1);
    });
  });

  describe("POST /api/rounds", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/rounds", {
        method: "POST",
        body: {
          patientId: "patient-1",
          doctorName: "Dr. Smith",
          notes: "Regular checkup",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(401);
    });

    it("returns 400 for invalid input", async () => {
      initializeAuthenticatedUserMocks();

      const request = createTestRequest("/api/rounds", {
        method: "POST",
        body: {
          patientId: "patient-1",
          doctorName: "", // Empty doctor name
          notes: "Regular checkup",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(400);
    });

    it("returns 403 for viewer trying to create round", async () => {
      initializeViewerUserMocks();

      prismaMock.userPatient.findUnique.mockResolvedValue(null);

      const request = createTestRequest("/api/rounds", {
        method: "POST",
        body: {
          patientId: "patient-1",
          doctorName: "Dr. Smith",
          notes: "Regular checkup",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(403);
    });

    it("creates completed round successfully", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const newRound = createMockMedicalRound({
        id: "new-round-1",
        patientId: patient.id,
        doctorName: "Dr. Johnson",
        specialty: "Orthopedics",
        notes: "Patient showing good progress",
        completedAt: new Date(),
        createdById: user.id,
      });

      prismaMock.medicalRound.create.mockResolvedValue({
        ...newRound,
        createdBy: { id: user.id, name: user.name, image: null },
      } as never);

      const request = createTestRequest("/api/rounds", {
        method: "POST",
        body: {
          patientId: patient.id,
          doctorName: "Dr. Johnson",
          specialty: "Orthopedics",
          notes: "Patient showing good progress",
          completedAt: new Date().toISOString(),
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{
        id: string;
        doctorName: string;
        specialty: string;
        notes: string;
      }>(response);
      expect(data.doctorName).toBe("Dr. Johnson");
      expect(data.specialty).toBe("Orthopedics");
      expect(data.notes).toBe("Patient showing good progress");
    });

    it("creates scheduled round successfully", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const scheduledTime = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const newRound = createMockMedicalRound({
        id: "new-round-2",
        patientId: patient.id,
        doctorName: "Dr. Wilson",
        specialty: "Neurology",
        notes: "Follow-up appointment",
        scheduledAt: scheduledTime,
        completedAt: null,
        createdById: user.id,
      });

      prismaMock.medicalRound.create.mockResolvedValue({
        ...newRound,
        createdBy: { id: user.id, name: user.name, image: null },
      } as never);

      const request = createTestRequest("/api/rounds", {
        method: "POST",
        body: {
          patientId: patient.id,
          doctorName: "Dr. Wilson",
          specialty: "Neurology",
          notes: "Follow-up appointment",
          scheduledAt: scheduledTime.toISOString(),
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{
        doctorName: string;
        scheduledAt: string;
        completedAt: null;
      }>(response);
      expect(data.doctorName).toBe("Dr. Wilson");
      expect(data.scheduledAt).toBeDefined();
      expect(data.completedAt).toBeNull();
    });

    it("creates round without specialty", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const newRound = createMockMedicalRound({
        id: "new-round-3",
        patientId: patient.id,
        doctorName: "Nurse Practitioner",
        specialty: null,
        notes: "Routine nursing check",
        createdById: user.id,
      });

      prismaMock.medicalRound.create.mockResolvedValue({
        ...newRound,
        createdBy: { id: user.id, name: user.name, image: null },
      } as never);

      const request = createTestRequest("/api/rounds", {
        method: "POST",
        body: {
          patientId: patient.id,
          doctorName: "Nurse Practitioner",
          notes: "Routine nursing check",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{ specialty: null }>(response);
      expect(data.specialty).toBeNull();
    });
  });
});
