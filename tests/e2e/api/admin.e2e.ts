import { describe, it, expect, beforeEach, vi } from "vitest";
import { GET, POST } from "@/app/api/admin/whitelist/route";
import {
  initializeAdminMocks,
  initializeAuthenticatedUserMocks,
  initializeUnauthenticatedMocks,
} from "../../helpers/mock-initializers";
import { prismaMock, createMockWhitelistEntry } from "../../__mocks__/prisma";
import { createTestRequest, parseResponse } from "../../helpers/test-client";

// Mock the admin module
vi.mock("@/lib/admin", () => ({
  isAdmin: vi.fn().mockImplementation((email: string) => {
    return email === "admin@example.com";
  }),
}));

describe("/api/admin/whitelist", () => {
  describe("GET /api/admin/whitelist", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const response = await GET(createTestRequest("/api/admin/whitelist") as never);

      expect(response.status).toBe(401);
    });

    it("returns 401 for non-admin user", async () => {
      initializeAuthenticatedUserMocks();

      const response = await GET(createTestRequest("/api/admin/whitelist") as never);

      expect(response.status).toBe(401);
    });

    it("returns whitelist entries for admin user", async () => {
      initializeAdminMocks("admin@example.com");

      const mockEntries = [
        createMockWhitelistEntry({ id: "wl-1", email: "user1@example.com" }),
        createMockWhitelistEntry({ id: "wl-2", email: "user2@example.com" }),
      ];

      prismaMock.whitelistEntry.findMany.mockResolvedValue(mockEntries as never);

      const response = await GET(createTestRequest("/api/admin/whitelist") as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{ entries: unknown[] }>(response);
      expect(data.entries).toHaveLength(2);
    });

    it("returns empty array when no whitelist entries", async () => {
      initializeAdminMocks("admin@example.com");

      prismaMock.whitelistEntry.findMany.mockResolvedValue([]);

      const response = await GET(createTestRequest("/api/admin/whitelist") as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{ entries: unknown[] }>(response);
      expect(data.entries).toHaveLength(0);
    });
  });

  describe("POST /api/admin/whitelist", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/admin/whitelist", {
        method: "POST",
        body: { email: "newuser@example.com" },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(401);
    });

    it("returns 401 for non-admin user", async () => {
      initializeAuthenticatedUserMocks();

      const request = createTestRequest("/api/admin/whitelist", {
        method: "POST",
        body: { email: "newuser@example.com" },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(401);
    });

    it("adds email to whitelist for admin user", async () => {
      const { admin } = initializeAdminMocks("admin@example.com");

      prismaMock.whitelistEntry.findUnique.mockResolvedValue(null);
      prismaMock.whitelistEntry.create.mockResolvedValue(
        createMockWhitelistEntry({
          id: "wl-new",
          email: "newuser@example.com",
          approvedBy: admin.email,
          approvedAt: new Date(),
        }) as never
      );

      const request = createTestRequest("/api/admin/whitelist", {
        method: "POST",
        body: { email: "newuser@example.com" },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{ email: string }>(response);
      expect(data.email).toBe("newuser@example.com");
    });

    it("returns 400 for invalid email format", async () => {
      initializeAdminMocks("admin@example.com");

      const request = createTestRequest("/api/admin/whitelist", {
        method: "POST",
        body: { email: "not-an-email" },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(400);
    });

    it("returns 400 if email already exists in whitelist", async () => {
      initializeAdminMocks("admin@example.com");

      prismaMock.whitelistEntry.findUnique.mockResolvedValue(
        createMockWhitelistEntry({ email: "existing@example.com" }) as never
      );

      const request = createTestRequest("/api/admin/whitelist", {
        method: "POST",
        body: { email: "existing@example.com" },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(400);
      const data = await parseResponse<{ error: string }>(response);
      expect(data.error).toContain("ya está");
    });

    it("converts email to lowercase", async () => {
      initializeAdminMocks("admin@example.com");

      prismaMock.whitelistEntry.findUnique.mockResolvedValue(null);
      prismaMock.whitelistEntry.create.mockResolvedValue(
        createMockWhitelistEntry({ email: "uppercase@example.com" }) as never
      );

      const request = createTestRequest("/api/admin/whitelist", {
        method: "POST",
        body: { email: "UPPERCASE@EXAMPLE.COM" },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      expect(prismaMock.whitelistEntry.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: "uppercase@example.com",
          }),
        })
      );
    });
  });
});
