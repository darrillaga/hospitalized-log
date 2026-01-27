import { describe, it, expect, beforeEach } from "vitest";
import { GET, POST } from "@/app/api/vitals/route";
import {
  initializeAuthenticatedUserMocks,
  initializeUnauthenticatedMocks,
  initializeViewerUserMocks,
  initializeUserWithoutPatientAccess,
} from "../../helpers/mock-initializers";
import { prismaMock, createMockVitalSign } from "../../__mocks__/prisma";
import { createTestRequest, parseResponse, withPatientId } from "../../helpers/test-client";
import { bloodPressureVital, temperatureVital, oxygenVital } from "../../fixtures/patients";

describe("/api/vitals", () => {
  describe("GET /api/vitals", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/vitals", withPatientId("patient-1"));

      const response = await GET(request as never);

      expect(response.status).toBe(401);
    });

    it("returns 400 when patientId is missing", async () => {
      initializeAuthenticatedUserMocks();

      const request = createTestRequest("/api/vitals");

      const response = await GET(request as never);

      expect(response.status).toBe(400);
      const data = await parseResponse<{ error: string }>(response);
      expect(data.error).toBe("patientId is required");
    });

    it("returns 403 when user has no access to patient", async () => {
      initializeUserWithoutPatientAccess();

      const request = createTestRequest("/api/vitals", withPatientId("patient-1"));

      const response = await GET(request as never);

      expect(response.status).toBe(403);
    });

    it("returns vital signs for authorized user", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const mockVitals = [
        { ...bloodPressureVital, recordedByUser: { id: user.id, name: user.name } },
        { ...temperatureVital, recordedByUser: { id: user.id, name: user.name } },
        { ...oxygenVital, recordedByUser: { id: user.id, name: user.name } },
      ];

      prismaMock.vitalSign.findMany.mockResolvedValue(mockVitals as never);

      const request = createTestRequest("/api/vitals", withPatientId(patient.id));

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{ vitals: unknown[] }>(response);
      expect(data.vitals).toHaveLength(3);
    });

    it("filters by vital type when specified", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const mockVitals = [
        { ...bloodPressureVital, recordedByUser: { id: user.id, name: user.name } },
      ];

      prismaMock.vitalSign.findMany.mockResolvedValue(mockVitals as never);

      const request = createTestRequest("/api/vitals", {
        searchParams: { patientId: patient.id, type: "BLOOD_PRESSURE" },
      });

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{ vitals: unknown[] }>(response);
      expect(data.vitals).toHaveLength(1);
    });

    it("respects limit parameter", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const mockVitals = Array(10)
        .fill(null)
        .map((_, i) => ({
          ...createMockVitalSign({ id: `vital-${i}` }),
          recordedByUser: { id: user.id, name: user.name },
        }));

      prismaMock.vitalSign.findMany.mockResolvedValue(mockVitals as never);

      const request = createTestRequest("/api/vitals", {
        searchParams: { patientId: patient.id, limit: "10" },
      });

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{ vitals: unknown[] }>(response);
      expect(data.vitals).toHaveLength(10);
    });
  });

  describe("POST /api/vitals", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/vitals", {
        method: "POST",
        body: {
          patientId: "patient-1",
          type: "BLOOD_PRESSURE",
          value: "120/80",
          unit: "mmHg",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(401);
    });

    it("returns 400 for invalid input", async () => {
      initializeAuthenticatedUserMocks();

      const request = createTestRequest("/api/vitals", {
        method: "POST",
        body: {
          patientId: "patient-1",
          type: "INVALID_TYPE",
          value: "120/80",
          unit: "mmHg",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(400);
    });

    it("returns 403 for viewer trying to record vital", async () => {
      initializeViewerUserMocks();

      prismaMock.userPatient.findUnique.mockResolvedValue(null);

      const request = createTestRequest("/api/vitals", {
        method: "POST",
        body: {
          patientId: "patient-1",
          type: "BLOOD_PRESSURE",
          value: "120/80",
          unit: "mmHg",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(403);
    });

    it("records blood pressure successfully", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const newVital = createMockVitalSign({
        id: "new-vital-1",
        patientId: patient.id,
        type: "BLOOD_PRESSURE",
        value: "118/75",
        unit: "mmHg",
        recordedBy: user.id,
      });

      prismaMock.vitalSign.create.mockResolvedValue({
        ...newVital,
        recordedByUser: { id: user.id, name: user.name },
      } as never);

      const request = createTestRequest("/api/vitals", {
        method: "POST",
        body: {
          patientId: patient.id,
          type: "BLOOD_PRESSURE",
          value: "118/75",
          unit: "mmHg",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{ type: string; value: string; unit: string }>(response);
      expect(data.type).toBe("BLOOD_PRESSURE");
      expect(data.value).toBe("118/75");
      expect(data.unit).toBe("mmHg");
    });

    it("records temperature successfully", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const newVital = createMockVitalSign({
        id: "new-vital-2",
        patientId: patient.id,
        type: "TEMPERATURE",
        value: "37.2",
        unit: "°C",
      });

      prismaMock.vitalSign.create.mockResolvedValue({
        ...newVital,
        recordedByUser: { id: user.id, name: user.name },
      } as never);

      const request = createTestRequest("/api/vitals", {
        method: "POST",
        body: {
          patientId: patient.id,
          type: "TEMPERATURE",
          value: "37.2",
          unit: "°C",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{ type: string; value: string }>(response);
      expect(data.type).toBe("TEMPERATURE");
      expect(data.value).toBe("37.2");
    });

    it("records oxygen saturation successfully", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const newVital = createMockVitalSign({
        id: "new-vital-3",
        patientId: patient.id,
        type: "OXYGEN",
        value: "98",
        unit: "%",
      });

      prismaMock.vitalSign.create.mockResolvedValue({
        ...newVital,
        recordedByUser: { id: user.id, name: user.name },
      } as never);

      const request = createTestRequest("/api/vitals", {
        method: "POST",
        body: {
          patientId: patient.id,
          type: "OXYGEN",
          value: "98",
          unit: "%",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{ type: string; value: string }>(response);
      expect(data.type).toBe("OXYGEN");
    });

    it("records heart rate successfully", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const newVital = createMockVitalSign({
        id: "new-vital-4",
        patientId: patient.id,
        type: "HEART_RATE",
        value: "72",
        unit: "bpm",
      });

      prismaMock.vitalSign.create.mockResolvedValue({
        ...newVital,
        recordedByUser: { id: user.id, name: user.name },
      } as never);

      const request = createTestRequest("/api/vitals", {
        method: "POST",
        body: {
          patientId: patient.id,
          type: "HEART_RATE",
          value: "72",
          unit: "bpm",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{ type: string; value: string }>(response);
      expect(data.type).toBe("HEART_RATE");
    });

    it("records pain level successfully", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const newVital = createMockVitalSign({
        id: "new-vital-5",
        patientId: patient.id,
        type: "PAIN_LEVEL",
        value: "3",
        unit: "/10",
      });

      prismaMock.vitalSign.create.mockResolvedValue({
        ...newVital,
        recordedByUser: { id: user.id, name: user.name },
      } as never);

      const request = createTestRequest("/api/vitals", {
        method: "POST",
        body: {
          patientId: patient.id,
          type: "PAIN_LEVEL",
          value: "3",
          unit: "/10",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{ type: string; value: string }>(response);
      expect(data.type).toBe("PAIN_LEVEL");
    });

    it("records vital with notes", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const newVital = createMockVitalSign({
        id: "new-vital-6",
        patientId: patient.id,
        type: "BLOOD_PRESSURE",
        value: "130/85",
        unit: "mmHg",
        notes: "Slightly elevated after walking",
      });

      prismaMock.vitalSign.create.mockResolvedValue({
        ...newVital,
        recordedByUser: { id: user.id, name: user.name },
      } as never);

      const request = createTestRequest("/api/vitals", {
        method: "POST",
        body: {
          patientId: patient.id,
          type: "BLOOD_PRESSURE",
          value: "130/85",
          unit: "mmHg",
          notes: "Slightly elevated after walking",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{ notes: string }>(response);
      expect(data.notes).toBe("Slightly elevated after walking");
    });

    it("accepts custom recordedAt timestamp", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const customTime = new Date("2024-01-15T10:30:00Z");
      const newVital = createMockVitalSign({
        id: "new-vital-7",
        patientId: patient.id,
        type: "TEMPERATURE",
        value: "36.8",
        unit: "°C",
        recordedAt: customTime,
      });

      prismaMock.vitalSign.create.mockResolvedValue({
        ...newVital,
        recordedByUser: { id: user.id, name: user.name },
      } as never);

      const request = createTestRequest("/api/vitals", {
        method: "POST",
        body: {
          patientId: patient.id,
          type: "TEMPERATURE",
          value: "36.8",
          unit: "°C",
          recordedAt: customTime.toISOString(),
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
    });
  });
});
