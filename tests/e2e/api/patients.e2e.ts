import { describe, it, expect, beforeEach } from "vitest";
import { GET, POST } from "@/app/api/patients/route";
import {
  GET as GETPatient,
  PUT as PUTPatient,
  DELETE as DELETEPatient,
} from "@/app/api/patients/[patientId]/route";
import {
  initializeAuthenticatedUserMocks,
  initializeUnauthenticatedMocks,
  initializeViewerUserMocks,
  initializeUserWithoutPatientAccess,
} from "../../helpers/mock-initializers";
import { prismaMock, createMockPatient, createMockUserPatient } from "../../__mocks__/prisma";
import { createTestRequest, createRouteContext, parseResponse } from "../../helpers/test-client";
import { testPatient } from "../../fixtures/patients";

describe("/api/patients", () => {
  describe("GET /api/patients", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const response = await GET(createTestRequest("/api/patients") as never);

      expect(response.status).toBe(401);
      const data = await parseResponse<{ error: string }>(response);
      expect(data.error).toBe("Unauthorized");
    });

    it("returns list of patients for authenticated user", async () => {
      const { user, patient, userPatient } = initializeAuthenticatedUserMocks();

      prismaMock.userPatient.findMany.mockResolvedValue([
        {
          ...userPatient,
          patient,
        },
      ] as never);
      prismaMock.userPatient.count.mockResolvedValue(1);
      prismaMock.featureFlag.findUnique.mockResolvedValue({
        id: "ff-1",
        userId: user.id,
        maxPatients: 1,
        isPremium: false,
        premiumUntil: null,
        aiAutoExtract: false,
        aiChat: false,
        aiRecap: false,
        whatsappNotifications: false,
        multiPatient: false,
        unlimitedMembers: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const response = await GET(createTestRequest("/api/patients") as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{
        patients: unknown[];
        canCreate: boolean;
        currentCount: number;
        maxPatients: number;
      }>(response);
      expect(data.patients).toHaveLength(1);
      expect(data.canCreate).toBe(false); // 1/1 patients used
      expect(data.maxPatients).toBe(1);
    });

    it("returns canCreate true when user has room for more patients", async () => {
      const { user, patient, userPatient } = initializeAuthenticatedUserMocks();

      prismaMock.userPatient.findMany.mockResolvedValue([
        {
          ...userPatient,
          patient,
        },
      ] as never);
      prismaMock.userPatient.count.mockResolvedValue(1);
      prismaMock.featureFlag.findUnique.mockResolvedValue({
        id: "ff-1",
        userId: user.id,
        maxPatients: 5,
        isPremium: true,
        premiumUntil: null,
        aiAutoExtract: true,
        aiChat: true,
        aiRecap: true,
        whatsappNotifications: true,
        multiPatient: true,
        unlimitedMembers: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const response = await GET(createTestRequest("/api/patients") as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{
        patients: unknown[];
        canCreate: boolean;
        currentCount: number;
        maxPatients: number;
      }>(response);
      expect(data.canCreate).toBe(true); // 1/5 patients used
      expect(data.maxPatients).toBe(5);
    });
  });

  describe("POST /api/patients", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/patients", {
        method: "POST",
        body: {
          name: "New Patient",
          hospital: "Test Hospital",
          admissionDate: new Date().toISOString(),
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(401);
    });

    it("creates a new patient successfully", async () => {
      const { user } = initializeAuthenticatedUserMocks();

      const newPatientData = {
        name: "New Patient",
        roomNumber: "201",
        floor: "2",
        hospital: "Test Hospital",
        admissionDate: new Date().toISOString(),
      };

      prismaMock.userPatient.count.mockResolvedValue(0);
      prismaMock.featureFlag.findUnique.mockResolvedValue({
        id: "ff-1",
        userId: user.id,
        maxPatients: 1,
        isPremium: false,
        premiumUntil: null,
        aiAutoExtract: false,
        aiChat: false,
        aiRecap: false,
        whatsappNotifications: false,
        multiPatient: false,
        unlimitedMembers: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const createdPatient = createMockPatient({
        id: "new-patient-1",
        name: newPatientData.name,
        roomNumber: newPatientData.roomNumber,
        floor: newPatientData.floor,
        hospital: newPatientData.hospital,
        admissionDate: new Date(newPatientData.admissionDate),
      });

      prismaMock.$transaction.mockImplementation(async (callback) => {
        const tx = {
          patient: {
            create: async () => createdPatient,
          },
          userPatient: {
            count: async () => 0,
            create: async () => ({ id: "up-new", userId: user.id, patientId: createdPatient.id }),
          },
        };
        return callback(tx as never);
      });

      const request = createTestRequest("/api/patients", {
        method: "POST",
        body: newPatientData,
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{ id: string; name: string; role: string }>(response);
      expect(data.name).toBe(newPatientData.name);
      expect(data.role).toBe("OWNER");
    });

    it("returns 403 when patient limit reached", async () => {
      const { user } = initializeAuthenticatedUserMocks();

      prismaMock.userPatient.count.mockResolvedValue(1);
      prismaMock.featureFlag.findUnique.mockResolvedValue({
        id: "ff-1",
        userId: user.id,
        maxPatients: 1,
        isPremium: false,
        premiumUntil: null,
        aiAutoExtract: false,
        aiChat: false,
        aiRecap: false,
        whatsappNotifications: false,
        multiPatient: false,
        unlimitedMembers: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const request = createTestRequest("/api/patients", {
        method: "POST",
        body: {
          name: "Another Patient",
          hospital: "Test Hospital",
          admissionDate: new Date().toISOString(),
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(403);
      const data = await parseResponse<{ error: string }>(response);
      expect(data.error).toContain("Patient limit reached");
    });

    it("returns 400 for invalid input", async () => {
      const { user } = initializeAuthenticatedUserMocks();

      // Setup mocks so user can create patients (doesn't hit 403 limit)
      prismaMock.userPatient.count.mockResolvedValue(0);
      prismaMock.featureFlag.findUnique.mockResolvedValue({
        id: "ff-1",
        userId: user.id,
        maxPatients: 5,
        isPremium: false,
        premiumUntil: null,
        aiAutoExtract: false,
        aiChat: false,
        aiRecap: false,
        whatsappNotifications: false,
        multiPatient: false,
        unlimitedMembers: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const request = createTestRequest("/api/patients", {
        method: "POST",
        body: {
          // Missing required fields
          name: "",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(400);
    });
  });
});

describe("/api/patients/[patientId]", () => {
  describe("GET /api/patients/[patientId]", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const response = await GETPatient(
        createTestRequest("/api/patients/patient-1") as never,
        createRouteContext({ patientId: "patient-1" })
      );

      expect(response.status).toBe(401);
    });

    it("returns patient data for authorized user", async () => {
      const { patient } = initializeAuthenticatedUserMocks();

      prismaMock.patient.findUnique.mockResolvedValue({
        ...patient,
        emergencyContacts: [],
      } as never);

      const response = await GETPatient(
        createTestRequest("/api/patients/patient-1") as never,
        createRouteContext({ patientId: patient.id })
      );

      expect(response.status).toBe(200);
      const data = await parseResponse<{ id: string; name: string; role: string }>(response);
      expect(data.id).toBe(patient.id);
      expect(data.name).toBe(patient.name);
      expect(data.role).toBe("OWNER");
    });

    it("returns 403 when user has no access to patient", async () => {
      initializeUserWithoutPatientAccess();

      const response = await GETPatient(
        createTestRequest("/api/patients/patient-1") as never,
        createRouteContext({ patientId: "patient-1" })
      );

      expect(response.status).toBe(403);
    });
  });

  describe("PUT /api/patients/[patientId]", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/patients/patient-1", {
        method: "PUT",
        body: { name: "Updated Name" },
      });

      const response = await PUTPatient(
        request as never,
        createRouteContext({ patientId: "patient-1" })
      );

      expect(response.status).toBe(401);
    });

    it("updates patient successfully for owner", async () => {
      const { user, patient, userPatient } = initializeAuthenticatedUserMocks();

      const updatedPatient = {
        ...patient,
        name: "Updated Patient Name",
        emergencyContacts: [],
      };

      prismaMock.patient.update.mockResolvedValue(updatedPatient as never);
      prismaMock.userPatient.findUnique
        .mockResolvedValueOnce({ ...userPatient, patient } as never) // First call for access validation
        .mockResolvedValueOnce(userPatient as never); // Second call for updated access

      const request = createTestRequest("/api/patients/patient-1", {
        method: "PUT",
        body: { name: "Updated Patient Name" },
      });

      const response = await PUTPatient(
        request as never,
        createRouteContext({ patientId: patient.id })
      );

      expect(response.status).toBe(200);
      const data = await parseResponse<{ name: string }>(response);
      expect(data.name).toBe("Updated Patient Name");
    });

    it("returns 403 for viewer trying to update", async () => {
      const { patient } = initializeViewerUserMocks();

      // Viewer should not have CAREGIVER access
      prismaMock.userPatient.findUnique.mockResolvedValue(null);

      const request = createTestRequest("/api/patients/patient-1", {
        method: "PUT",
        body: { name: "Updated Name" },
      });

      const response = await PUTPatient(
        request as never,
        createRouteContext({ patientId: patient.id })
      );

      expect(response.status).toBe(403);
    });

    it("can set patient as primary", async () => {
      const { user, patient, userPatient } = initializeAuthenticatedUserMocks();

      prismaMock.userPatient.updateMany.mockResolvedValue({ count: 1 });
      prismaMock.userPatient.update.mockResolvedValue({ ...userPatient, isPrimary: true } as never);
      prismaMock.patient.update.mockResolvedValue({ ...patient, emergencyContacts: [] } as never);
      prismaMock.userPatient.findUnique
        .mockResolvedValueOnce({ ...userPatient, patient } as never)
        .mockResolvedValueOnce({ ...userPatient, isPrimary: true } as never);

      const request = createTestRequest("/api/patients/patient-1", {
        method: "PUT",
        body: { isPrimary: true },
      });

      const response = await PUTPatient(
        request as never,
        createRouteContext({ patientId: patient.id })
      );

      expect(response.status).toBe(200);
      const data = await parseResponse<{ isPrimary: boolean }>(response);
      expect(data.isPrimary).toBe(true);
    });
  });

  describe("DELETE /api/patients/[patientId]", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const response = await DELETEPatient(
        createTestRequest("/api/patients/patient-1", { method: "DELETE" }) as never,
        createRouteContext({ patientId: "patient-1" })
      );

      expect(response.status).toBe(401);
    });

    it("deletes patient successfully for owner", async () => {
      const { patient, userPatient } = initializeAuthenticatedUserMocks();

      prismaMock.patient.delete.mockResolvedValue(patient as never);
      prismaMock.userPatient.findFirst.mockResolvedValue(null);

      const response = await DELETEPatient(
        createTestRequest("/api/patients/patient-1", { method: "DELETE" }) as never,
        createRouteContext({ patientId: patient.id })
      );

      expect(response.status).toBe(200);
      const data = await parseResponse<{ success: boolean }>(response);
      expect(data.success).toBe(true);
    });

    it("returns 403 for non-owner trying to delete", async () => {
      initializeViewerUserMocks();

      // Viewer doesn't have OWNER access
      prismaMock.userPatient.findUnique.mockResolvedValue(null);

      const response = await DELETEPatient(
        createTestRequest("/api/patients/patient-1", { method: "DELETE" }) as never,
        createRouteContext({ patientId: "patient-1" })
      );

      expect(response.status).toBe(403);
    });

    it("makes next patient primary after deletion", async () => {
      const { patient, user } = initializeAuthenticatedUserMocks();

      const remainingPatient = createMockUserPatient({
        id: "up-remaining",
        userId: user.id,
        patientId: "patient-2",
        isPrimary: false,
      });

      prismaMock.patient.delete.mockResolvedValue(patient as never);
      prismaMock.userPatient.findFirst.mockResolvedValue(remainingPatient as never);
      prismaMock.userPatient.update.mockResolvedValue({
        ...remainingPatient,
        isPrimary: true,
      } as never);

      const response = await DELETEPatient(
        createTestRequest("/api/patients/patient-1", { method: "DELETE" }) as never,
        createRouteContext({ patientId: patient.id })
      );

      expect(response.status).toBe(200);
      expect(prismaMock.userPatient.update).toHaveBeenCalled();
    });
  });
});
