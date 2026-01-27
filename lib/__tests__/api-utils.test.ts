import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  unauthorized,
  badRequest,
  notFound,
  forbidden,
  serverError,
  getAuthenticatedUser,
  validatePatientAccess,
  canCreatePatient,
  getPrimaryPatientId,
  getUserPatients,
} from "../api-utils";

vi.mock("next-auth", () => ({
  getServerSession: vi.fn(),
}));

vi.mock("@/lib/auth/options", () => ({
  authOptions: {},
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    userPatient: { findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn() },
    featureFlag: { findUnique: vi.fn() },
  },
}));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/db";

describe("api-utils", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("response helpers", () => {
    it("unauthorized returns 401", () => {
      const response = unauthorized();
      expect(response.status).toBe(401);
    });

    it("badRequest returns 400 with message", () => {
      const response = badRequest("Invalid input");
      expect(response.status).toBe(400);
    });

    it("notFound returns 404", () => {
      const response = notFound("Resource not found");
      expect(response.status).toBe(404);
    });

    it("notFound returns 404 with default message", () => {
      const response = notFound();
      expect(response.status).toBe(404);
    });

    it("forbidden returns 403", () => {
      const response = forbidden("Access denied");
      expect(response.status).toBe(403);
    });

    it("forbidden returns 403 with default message", () => {
      const response = forbidden();
      expect(response.status).toBe(403);
    });

    it("serverError returns 500", () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const response = serverError("Something went wrong");
      expect(response.status).toBe(500);
      consoleSpy.mockRestore();
    });

    it("serverError returns 500 with default message", () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const response = serverError();
      expect(response.status).toBe(500);
      consoleSpy.mockRestore();
    });
  });

  describe("getAuthenticatedUser", () => {
    it("returns null when no session", async () => {
      vi.mocked(getServerSession).mockResolvedValue(null);
      const result = await getAuthenticatedUser();
      expect(result).toBeNull();
    });

    it("returns null when session has no user email", async () => {
      vi.mocked(getServerSession).mockResolvedValue({ user: {} } as never);
      const result = await getAuthenticatedUser();
      expect(result).toBeNull();
    });

    it("returns user when session is valid", async () => {
      vi.mocked(getServerSession).mockResolvedValue({
        user: { email: "test@example.com" },
      } as never);
      const mockUser = { id: "user-1", email: "test@example.com", name: "Test" };
      vi.mocked(prisma.user.findUnique).mockResolvedValue(mockUser as never);

      const result = await getAuthenticatedUser();
      expect(result).toEqual(mockUser);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: "test@example.com" },
      });
    });

    it("returns null when user not found in database", async () => {
      vi.mocked(getServerSession).mockResolvedValue({
        user: { email: "test@example.com" },
      } as never);
      vi.mocked(prisma.user.findUnique).mockResolvedValue(null);

      const result = await getAuthenticatedUser();
      expect(result).toBeNull();
    });
  });

  describe("validatePatientAccess", () => {
    it("returns null when user has no patient access", async () => {
      vi.mocked(prisma.userPatient.findUnique).mockResolvedValue(null);

      const result = await validatePatientAccess("user-1", "patient-1");
      expect(result).toBeNull();
    });

    it("returns userPatient when access exists without role check", async () => {
      const mockAccess = {
        userId: "user-1",
        patientId: "patient-1",
        role: "VIEWER",
        isPrimary: false,
        patient: { id: "patient-1", name: "Test Patient" },
      };
      vi.mocked(prisma.userPatient.findUnique).mockResolvedValue(mockAccess as never);

      const result = await validatePatientAccess("user-1", "patient-1");
      expect(result).toEqual(mockAccess);
    });

    it("returns null when user role is insufficient", async () => {
      const mockAccess = {
        userId: "user-1",
        patientId: "patient-1",
        role: "VIEWER",
        isPrimary: false,
        patient: { id: "patient-1" },
      };
      vi.mocked(prisma.userPatient.findUnique).mockResolvedValue(mockAccess as never);

      const result = await validatePatientAccess("user-1", "patient-1", "CAREGIVER" as never);
      expect(result).toBeNull();
    });

    it("returns access when user role meets required role", async () => {
      const mockAccess = {
        userId: "user-1",
        patientId: "patient-1",
        role: "OWNER",
        isPrimary: true,
        patient: { id: "patient-1" },
      };
      vi.mocked(prisma.userPatient.findUnique).mockResolvedValue(mockAccess as never);

      const result = await validatePatientAccess("user-1", "patient-1", "CAREGIVER" as never);
      expect(result).toEqual(mockAccess);
    });

    it("returns access when user role equals required role", async () => {
      const mockAccess = {
        userId: "user-1",
        patientId: "patient-1",
        role: "CAREGIVER",
        isPrimary: false,
        patient: { id: "patient-1" },
      };
      vi.mocked(prisma.userPatient.findUnique).mockResolvedValue(mockAccess as never);

      const result = await validatePatientAccess("user-1", "patient-1", "CAREGIVER" as never);
      expect(result).toEqual(mockAccess);
    });
  });

  describe("canCreatePatient", () => {
    it("returns canCreate true when under limit", async () => {
      vi.mocked(prisma.featureFlag.findUnique).mockResolvedValue(null);
      vi.mocked(prisma.userPatient.count).mockResolvedValue(0);

      const result = await canCreatePatient("user-1");
      expect(result).toEqual({
        canCreate: true,
        currentCount: 0,
        maxPatients: 1,
      });
    });

    it("returns canCreate false when at limit", async () => {
      vi.mocked(prisma.featureFlag.findUnique).mockResolvedValue(null);
      vi.mocked(prisma.userPatient.count).mockResolvedValue(1);

      const result = await canCreatePatient("user-1");
      expect(result).toEqual({
        canCreate: false,
        currentCount: 1,
        maxPatients: 1,
      });
    });

    it("uses feature flag maxPatients when available", async () => {
      vi.mocked(prisma.featureFlag.findUnique).mockResolvedValue({
        maxPatients: 5,
      } as never);
      vi.mocked(prisma.userPatient.count).mockResolvedValue(3);

      const result = await canCreatePatient("user-1");
      expect(result).toEqual({
        canCreate: true,
        currentCount: 3,
        maxPatients: 5,
      });
    });
  });

  describe("getPrimaryPatientId", () => {
    it("returns primary patient ID when exists", async () => {
      vi.mocked(prisma.userPatient.findFirst).mockResolvedValueOnce({
        patientId: "patient-primary",
      } as never);

      const result = await getPrimaryPatientId("user-1");
      expect(result).toBe("patient-primary");
    });

    it("falls back to first patient when no primary", async () => {
      vi.mocked(prisma.userPatient.findFirst)
        .mockResolvedValueOnce(null) // no primary
        .mockResolvedValueOnce({ patientId: "patient-first" } as never); // fallback

      const result = await getPrimaryPatientId("user-1");
      expect(result).toBe("patient-first");
    });

    it("returns null when user has no patients", async () => {
      vi.mocked(prisma.userPatient.findFirst)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null);

      const result = await getPrimaryPatientId("user-1");
      expect(result).toBeNull();
    });
  });

  describe("getUserPatients", () => {
    it("returns mapped patient data with roles", async () => {
      vi.mocked(prisma.userPatient.findMany).mockResolvedValue([
        {
          patient: { id: "p1", name: "Patient 1" },
          role: "OWNER",
          isPrimary: true,
        },
        {
          patient: { id: "p2", name: "Patient 2" },
          role: "VIEWER",
          isPrimary: false,
        },
      ] as never);

      const result = await getUserPatients("user-1");
      expect(result).toEqual([
        { id: "p1", name: "Patient 1", role: "OWNER", isPrimary: true },
        { id: "p2", name: "Patient 2", role: "VIEWER", isPrimary: false },
      ]);
    });

    it("returns empty array when user has no patients", async () => {
      vi.mocked(prisma.userPatient.findMany).mockResolvedValue([]);

      const result = await getUserPatients("user-1");
      expect(result).toEqual([]);
    });
  });
});
