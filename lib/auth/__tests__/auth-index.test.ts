import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("next-auth", () => ({
  getServerSession: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: {},
  prismaBase: {},
}));

vi.mock("@/lib/admin", () => ({
  isPremiumEmail: vi.fn(),
}));

vi.mock("@/lib/modules/audit/services/audit-context.service", () => ({
  runWithAuditContext: vi.fn(),
}));

vi.mock("@auth/prisma-adapter", () => ({
  PrismaAdapter: vi.fn(() => ({})),
}));

vi.mock("next-auth/providers/google", () => ({
  default: vi.fn(() => ({})),
}));

import { getSession, getCurrentUser, authOptions } from "../index";
import { getServerSession } from "next-auth";

describe("auth index", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getSession", () => {
    it("calls getServerSession with authOptions and returns the session", async () => {
      const mockSession = {
        user: { id: "user-1", name: "Test", email: "test@example.com" },
        expires: "2025-12-31",
      };
      vi.mocked(getServerSession).mockResolvedValue(mockSession);

      const result = await getSession();

      expect(getServerSession).toHaveBeenCalledWith(authOptions);
      expect(result).toEqual(mockSession);
    });

    it("returns null when no session exists", async () => {
      vi.mocked(getServerSession).mockResolvedValue(null);

      const result = await getSession();

      expect(getServerSession).toHaveBeenCalledWith(authOptions);
      expect(result).toBeNull();
    });
  });

  describe("getCurrentUser", () => {
    it("returns the user when session exists", async () => {
      const mockUser = { id: "user-1", name: "Test", email: "test@example.com" };
      vi.mocked(getServerSession).mockResolvedValue({
        user: mockUser,
        expires: "2025-12-31",
      });

      const result = await getCurrentUser();

      expect(result).toEqual(mockUser);
    });

    it("returns undefined when no session exists", async () => {
      vi.mocked(getServerSession).mockResolvedValue(null);

      const result = await getCurrentUser();

      expect(result).toBeUndefined();
    });

    it("returns undefined when session has no user", async () => {
      vi.mocked(getServerSession).mockResolvedValue({
        user: undefined,
        expires: "2025-12-31",
      } as never);

      const result = await getCurrentUser();

      expect(result).toBeUndefined();
    });
  });

  describe("re-exports", () => {
    it("re-exports authOptions from options module", () => {
      expect(authOptions).toBeDefined();
      expect(authOptions.callbacks).toBeDefined();
      expect(authOptions.session?.strategy).toBe("jwt");
    });
  });
});
