import { describe, it, expect, beforeEach } from "vitest";
import { GET, POST } from "@/app/api/medications/route";
import { GET as GETMed, PUT as PUTMed, DELETE as DELETEMed } from "@/app/api/medications/[id]/route";
import {
  initializeAuthenticatedUserMocks,
  initializeUnauthenticatedMocks,
  initializeViewerUserMocks,
  initializeUserWithoutPatientAccess,
} from "../../helpers/mock-initializers";
import { prismaMock, createMockMedication, createMockMedicationLog } from "../../__mocks__/prisma";
import { createTestRequest, createRouteContext, parseResponse, withPatientId } from "../../helpers/test-client";
import { activeMedication, inactiveMedication } from "../../fixtures/patients";

describe("/api/medications", () => {
  describe("GET /api/medications", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/medications", withPatientId("patient-1"));

      const response = await GET(request as never);

      expect(response.status).toBe(401);
    });

    it("returns 400 when patientId is missing", async () => {
      initializeAuthenticatedUserMocks();

      const request = createTestRequest("/api/medications");

      const response = await GET(request as never);

      expect(response.status).toBe(400);
      const data = await parseResponse<{ error: string }>(response);
      expect(data.error).toBe("Patient ID is required");
    });

    it("returns 403 when user has no access to patient", async () => {
      initializeUserWithoutPatientAccess();

      const request = createTestRequest("/api/medications", withPatientId("patient-1"));

      const response = await GET(request as never);

      expect(response.status).toBe(403);
    });

    it("returns all medications for authorized user", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const mockMedications = [
        {
          ...activeMedication,
          logs: [
            {
              ...createMockMedicationLog(),
              administeredByUser: { id: user.id, name: user.name },
            },
          ],
        },
        { ...inactiveMedication, logs: [] },
      ];

      prismaMock.medication.findMany.mockResolvedValue(mockMedications as never);

      const request = createTestRequest("/api/medications", withPatientId(patient.id));

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{ medications: unknown[] }>(response);
      expect(data.medications).toHaveLength(2);
    });

    it("filters to active medications when active=true", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const mockMedications = [
        {
          ...activeMedication,
          logs: [],
        },
      ];

      prismaMock.medication.findMany.mockResolvedValue(mockMedications as never);

      const request = createTestRequest("/api/medications", {
        searchParams: { patientId: patient.id, active: "true" },
      });

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{ medications: unknown[] }>(response);
      expect(data.medications).toHaveLength(1);
    });
  });

  describe("POST /api/medications", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/medications", {
        method: "POST",
        body: {
          patientId: "patient-1",
          name: "Test Med",
          dosage: "100mg",
          frequency: "Daily",
          startDate: new Date().toISOString(),
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(401);
    });

    it("returns 400 for invalid input", async () => {
      initializeAuthenticatedUserMocks();

      const request = createTestRequest("/api/medications", {
        method: "POST",
        body: {
          patientId: "patient-1",
          name: "", // Empty name
          dosage: "100mg",
          frequency: "Daily",
          startDate: new Date().toISOString(),
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(400);
    });

    it("returns 403 for viewer trying to create medication", async () => {
      initializeViewerUserMocks();

      prismaMock.userPatient.findUnique.mockResolvedValue(null);

      const request = createTestRequest("/api/medications", {
        method: "POST",
        body: {
          patientId: "patient-1",
          name: "Test Med",
          dosage: "100mg",
          frequency: "Daily",
          startDate: new Date().toISOString(),
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(403);
    });

    it("creates medication successfully", async () => {
      const { patient } = initializeAuthenticatedUserMocks();

      const newMedication = createMockMedication({
        id: "new-med-1",
        patientId: patient.id,
        name: "New Medication",
        dosage: "200mg",
        frequency: "Twice daily",
        startDate: new Date(),
      });

      prismaMock.medication.create.mockResolvedValue(newMedication as never);

      const request = createTestRequest("/api/medications", {
        method: "POST",
        body: {
          patientId: patient.id,
          name: "New Medication",
          dosage: "200mg",
          frequency: "Twice daily",
          startDate: new Date().toISOString(),
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{ id: string; name: string; dosage: string }>(response);
      expect(data.name).toBe("New Medication");
      expect(data.dosage).toBe("200mg");
    });

    it("creates medication with end date", async () => {
      const { patient } = initializeAuthenticatedUserMocks();

      const endDate = new Date();
      endDate.setDate(endDate.getDate() + 30);

      const newMedication = createMockMedication({
        id: "new-med-2",
        patientId: patient.id,
        name: "Time-limited Med",
        endDate,
      });

      prismaMock.medication.create.mockResolvedValue(newMedication as never);

      const request = createTestRequest("/api/medications", {
        method: "POST",
        body: {
          patientId: patient.id,
          name: "Time-limited Med",
          dosage: "50mg",
          frequency: "Once daily",
          startDate: new Date().toISOString(),
          endDate: endDate.toISOString(),
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{ endDate: string }>(response);
      expect(data.endDate).toBeDefined();
    });
  });
});

describe("/api/medications/[id]", () => {
  describe("GET /api/medications/[id]", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const response = await GETMed(
        createTestRequest("/api/medications/med-1"),
        createRouteContext({ id: "med-1" })
      );

      expect(response.status).toBe(401);
    });

    it("returns medication with logs for authenticated user", async () => {
      const { user } = initializeAuthenticatedUserMocks();

      prismaMock.medication.findUnique.mockResolvedValue({
        ...activeMedication,
        logs: [
          {
            id: "log-1",
            medicationId: activeMedication.id,
            administeredBy: user.id,
            administeredAt: new Date(),
            notes: null,
            administeredByUser: { id: user.id, name: user.name },
          },
        ],
      } as never);

      const response = await GETMed(
        createTestRequest("/api/medications/med-1"),
        createRouteContext({ id: activeMedication.id })
      );

      expect(response.status).toBe(200);
      const data = await parseResponse<{ id: string; name: string; logs: unknown[] }>(response);
      expect(data.id).toBe(activeMedication.id);
      expect(data.logs).toHaveLength(1);
    });

    it("returns 404 when medication not found", async () => {
      initializeAuthenticatedUserMocks();

      prismaMock.medication.findUnique.mockResolvedValue(null);

      const response = await GETMed(
        createTestRequest("/api/medications/nonexistent"),
        createRouteContext({ id: "nonexistent" })
      );

      expect(response.status).toBe(404);
    });
  });

  describe("PUT /api/medications/[id]", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/medications/med-1", {
        method: "PUT",
        body: { name: "Updated Medication" },
      });

      const response = await PUTMed(
        request,
        createRouteContext({ id: "med-1" })
      );

      expect(response.status).toBe(401);
    });

    it("updates medication successfully", async () => {
      initializeAuthenticatedUserMocks();

      prismaMock.medication.findUnique.mockResolvedValue(activeMedication as never);
      prismaMock.medication.update.mockResolvedValue({
        ...activeMedication,
        name: "Updated Medication",
      } as never);

      const request = createTestRequest("/api/medications/med-1", {
        method: "PUT",
        body: { name: "Updated Medication" },
      });

      const response = await PUTMed(
        request,
        createRouteContext({ id: activeMedication.id })
      );

      expect(response.status).toBe(200);
      const data = await parseResponse<{ name: string }>(response);
      expect(data.name).toBe("Updated Medication");
    });

    it("returns 404 when medication not found", async () => {
      initializeAuthenticatedUserMocks();

      prismaMock.medication.findUnique.mockResolvedValue(null);

      const request = createTestRequest("/api/medications/nonexistent", {
        method: "PUT",
        body: { name: "Updated" },
      });

      const response = await PUTMed(
        request,
        createRouteContext({ id: "nonexistent" })
      );

      expect(response.status).toBe(404);
    });

    it("can deactivate medication", async () => {
      initializeAuthenticatedUserMocks();

      prismaMock.medication.findUnique.mockResolvedValue(activeMedication as never);
      prismaMock.medication.update.mockResolvedValue({
        ...activeMedication,
        active: false,
      } as never);

      const request = createTestRequest("/api/medications/med-1", {
        method: "PUT",
        body: { active: false },
      });

      const response = await PUTMed(
        request,
        createRouteContext({ id: activeMedication.id })
      );

      expect(response.status).toBe(200);
      const data = await parseResponse<{ active: boolean }>(response);
      expect(data.active).toBe(false);
    });
  });

  describe("DELETE /api/medications/[id]", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/medications/med-1", { method: "DELETE" });

      const response = await DELETEMed(
        request,
        createRouteContext({ id: "med-1" })
      );

      expect(response.status).toBe(401);
    });

    it("deletes medication successfully", async () => {
      initializeAuthenticatedUserMocks();

      prismaMock.medication.findUnique.mockResolvedValue(activeMedication as never);
      prismaMock.medication.delete.mockResolvedValue(activeMedication as never);

      const request = createTestRequest("/api/medications/med-1", { method: "DELETE" });

      const response = await DELETEMed(
        request,
        createRouteContext({ id: activeMedication.id })
      );

      expect(response.status).toBe(200);
      const data = await parseResponse<{ success: boolean }>(response);
      expect(data.success).toBe(true);
    });

    it("returns 404 when medication not found", async () => {
      initializeAuthenticatedUserMocks();

      prismaMock.medication.findUnique.mockResolvedValue(null);

      const request = createTestRequest("/api/medications/nonexistent", { method: "DELETE" });

      const response = await DELETEMed(
        request,
        createRouteContext({ id: "nonexistent" })
      );

      expect(response.status).toBe(404);
    });
  });
});
