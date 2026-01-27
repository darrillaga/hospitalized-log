import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock dependencies before importing the module under test
vi.mock("@/lib/db", () => ({
  prisma: {
    whitelistEntry: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    userPatient: {
      upsert: vi.fn(),
    },
    featureFlag: {
      upsert: vi.fn(),
    },
  },
}));

vi.mock("@/lib/admin", () => ({
  isPremiumEmail: vi.fn(),
}));

vi.mock("@/lib/modules/audit/services/audit-context.service", () => ({
  runWithAuditContext: vi.fn((_ctx, fn) => fn()),
}));

vi.mock("@auth/prisma-adapter", () => ({
  PrismaAdapter: vi.fn(() => ({})),
}));

vi.mock("next-auth/providers/google", () => ({
  default: vi.fn(() => ({})),
}));

import { authOptions } from "../options";
import { prisma } from "@/lib/db";
import { isPremiumEmail } from "@/lib/admin";
import { runWithAuditContext } from "@/lib/modules/audit/services/audit-context.service";

// Extract callbacks for direct testing
const { signIn, jwt, session } = authOptions.callbacks!;

describe("auth options", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("signIn callback", () => {
    it("returns false if user has no email", async () => {
      const result = await signIn!({
        user: { id: "user-1", name: "Test", email: undefined } as never,
        account: null,
        profile: undefined,
        email: undefined,
        credentials: undefined,
      } as never);

      expect(result).toBe(false);
      expect(prisma.whitelistEntry.findUnique).not.toHaveBeenCalled();
    });

    it("returns '/unauthorized' if no whitelist entry found", async () => {
      vi.mocked(prisma.whitelistEntry.findUnique).mockResolvedValue(null);

      const result = await signIn!({
        user: { id: "user-1", name: "Test", email: "test@example.com" } as never,
        account: null,
        profile: undefined,
        email: undefined,
        credentials: undefined,
      } as never);

      expect(result).toBe("/unauthorized");
      expect(prisma.whitelistEntry.findUnique).toHaveBeenCalledWith({
        where: { email: "test@example.com" },
      });
    });

    it("returns '/unauthorized' if whitelist entry is not approved", async () => {
      vi.mocked(prisma.whitelistEntry.findUnique).mockResolvedValue({
        id: "wl-1",
        email: "test@example.com",
        approved: false,
        invitedForPatientId: null,
        invitedRole: null,
        invitedByUserId: null,
      } as never);

      const result = await signIn!({
        user: { id: "user-1", name: "Test", email: "test@example.com" } as never,
        account: null,
        profile: undefined,
        email: undefined,
        credentials: undefined,
      } as never);

      expect(result).toBe("/unauthorized");
    });

    it("lowercases the email when looking up whitelist entry", async () => {
      vi.mocked(prisma.whitelistEntry.findUnique).mockResolvedValue(null);

      await signIn!({
        user: { id: "user-1", name: "Test", email: "TEST@EXAMPLE.COM" } as never,
        account: null,
        profile: undefined,
        email: undefined,
        credentials: undefined,
      } as never);

      expect(prisma.whitelistEntry.findUnique).toHaveBeenCalledWith({
        where: { email: "test@example.com" },
      });
    });

    it("returns true for approved user with no invitation fields", async () => {
      vi.mocked(prisma.whitelistEntry.findUnique).mockResolvedValue({
        id: "wl-1",
        email: "test@example.com",
        approved: true,
        invitedForPatientId: null,
        invitedRole: null,
        invitedByUserId: null,
      } as never);
      vi.mocked(isPremiumEmail).mockReturnValue(false);

      const result = await signIn!({
        user: { id: "user-1", name: "Test", email: "test@example.com" } as never,
        account: null,
        profile: undefined,
        email: undefined,
        credentials: undefined,
      } as never);

      expect(result).toBe(true);
      expect(runWithAuditContext).toHaveBeenCalledWith(
        {
          userId: "user-1",
          userEmail: "test@example.com",
          source: "AUTH",
          requestPath: "/api/auth/callback",
        },
        expect.any(Function)
      );
      expect(prisma.userPatient.upsert).not.toHaveBeenCalled();
      expect(prisma.whitelistEntry.update).not.toHaveBeenCalled();
      expect(prisma.featureFlag.upsert).not.toHaveBeenCalled();
    });

    it("auto-assigns invited user to patient and clears invitation fields", async () => {
      vi.mocked(prisma.whitelistEntry.findUnique).mockResolvedValue({
        id: "wl-1",
        email: "test@example.com",
        approved: true,
        invitedForPatientId: "patient-1",
        invitedRole: "VIEWER",
        invitedByUserId: "inviter-1",
      } as never);
      vi.mocked(prisma.userPatient.upsert).mockResolvedValue({} as never);
      vi.mocked(prisma.whitelistEntry.update).mockResolvedValue({} as never);
      vi.mocked(isPremiumEmail).mockReturnValue(false);

      const result = await signIn!({
        user: { id: "user-1", name: "Test", email: "test@example.com" } as never,
        account: null,
        profile: undefined,
        email: undefined,
        credentials: undefined,
      } as never);

      expect(result).toBe(true);
      expect(prisma.userPatient.upsert).toHaveBeenCalledWith({
        where: {
          userId_patientId: {
            userId: "user-1",
            patientId: "patient-1",
          },
        },
        update: {},
        create: {
          userId: "user-1",
          patientId: "patient-1",
          role: "VIEWER",
          isPrimary: false,
        },
      });
      expect(prisma.whitelistEntry.update).toHaveBeenCalledWith({
        where: { id: "wl-1" },
        data: {
          invitedForPatientId: null,
          invitedRole: null,
          invitedByUserId: null,
        },
      });
    });

    it("does not auto-assign if user has no id even with invitation fields", async () => {
      vi.mocked(prisma.whitelistEntry.findUnique).mockResolvedValue({
        id: "wl-1",
        email: "test@example.com",
        approved: true,
        invitedForPatientId: "patient-1",
        invitedRole: "VIEWER",
        invitedByUserId: "inviter-1",
      } as never);
      vi.mocked(isPremiumEmail).mockReturnValue(false);

      const result = await signIn!({
        user: { id: undefined, name: "Test", email: "test@example.com" } as never,
        account: null,
        profile: undefined,
        email: undefined,
        credentials: undefined,
      } as never);

      expect(result).toBe(true);
      expect(prisma.userPatient.upsert).not.toHaveBeenCalled();
      expect(prisma.whitelistEntry.update).not.toHaveBeenCalled();
    });

    it("does not auto-assign if invitedRole is missing", async () => {
      vi.mocked(prisma.whitelistEntry.findUnique).mockResolvedValue({
        id: "wl-1",
        email: "test@example.com",
        approved: true,
        invitedForPatientId: "patient-1",
        invitedRole: null,
        invitedByUserId: "inviter-1",
      } as never);
      vi.mocked(isPremiumEmail).mockReturnValue(false);

      const result = await signIn!({
        user: { id: "user-1", name: "Test", email: "test@example.com" } as never,
        account: null,
        profile: undefined,
        email: undefined,
        credentials: undefined,
      } as never);

      expect(result).toBe(true);
      expect(prisma.userPatient.upsert).not.toHaveBeenCalled();
    });

    it("does not auto-assign if invitedForPatientId is missing", async () => {
      vi.mocked(prisma.whitelistEntry.findUnique).mockResolvedValue({
        id: "wl-1",
        email: "test@example.com",
        approved: true,
        invitedForPatientId: null,
        invitedRole: "VIEWER",
        invitedByUserId: "inviter-1",
      } as never);
      vi.mocked(isPremiumEmail).mockReturnValue(false);

      const result = await signIn!({
        user: { id: "user-1", name: "Test", email: "test@example.com" } as never,
        account: null,
        profile: undefined,
        email: undefined,
        credentials: undefined,
      } as never);

      expect(result).toBe(true);
      expect(prisma.userPatient.upsert).not.toHaveBeenCalled();
    });

    it("logs error and still returns true if auto-assignment fails", async () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      vi.mocked(prisma.whitelistEntry.findUnique).mockResolvedValue({
        id: "wl-1",
        email: "test@example.com",
        approved: true,
        invitedForPatientId: "patient-1",
        invitedRole: "VIEWER",
        invitedByUserId: "inviter-1",
      } as never);
      vi.mocked(prisma.userPatient.upsert).mockRejectedValue(new Error("DB error"));
      vi.mocked(isPremiumEmail).mockReturnValue(false);

      const result = await signIn!({
        user: { id: "user-1", name: "Test", email: "test@example.com" } as never,
        account: null,
        profile: undefined,
        email: undefined,
        credentials: undefined,
      } as never);

      expect(result).toBe(true);
      expect(consoleSpy).toHaveBeenCalledWith(
        "Failed to auto-assign invited user to patient"
      );
      // whitelistEntry.update should not be called since upsert failed
      expect(prisma.whitelistEntry.update).not.toHaveBeenCalled();

      consoleSpy.mockRestore();
    });

    it("logs error if whitelistEntry.update fails during invitation clearing", async () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      vi.mocked(prisma.whitelistEntry.findUnique).mockResolvedValue({
        id: "wl-1",
        email: "test@example.com",
        approved: true,
        invitedForPatientId: "patient-1",
        invitedRole: "VIEWER",
        invitedByUserId: "inviter-1",
      } as never);
      vi.mocked(prisma.userPatient.upsert).mockResolvedValue({} as never);
      vi.mocked(prisma.whitelistEntry.update).mockRejectedValue(
        new Error("Update failed")
      );
      vi.mocked(isPremiumEmail).mockReturnValue(false);

      const result = await signIn!({
        user: { id: "user-1", name: "Test", email: "test@example.com" } as never,
        account: null,
        profile: undefined,
        email: undefined,
        credentials: undefined,
      } as never);

      expect(result).toBe(true);
      expect(consoleSpy).toHaveBeenCalledWith(
        "Failed to auto-assign invited user to patient"
      );

      consoleSpy.mockRestore();
    });

    it("auto-provisions premium status for premium email users", async () => {
      vi.mocked(prisma.whitelistEntry.findUnique).mockResolvedValue({
        id: "wl-1",
        email: "premium@example.com",
        approved: true,
        invitedForPatientId: null,
        invitedRole: null,
        invitedByUserId: null,
      } as never);
      vi.mocked(isPremiumEmail).mockReturnValue(true);
      vi.mocked(prisma.featureFlag.upsert).mockResolvedValue({} as never);

      const result = await signIn!({
        user: { id: "user-1", name: "Test", email: "premium@example.com" } as never,
        account: null,
        profile: undefined,
        email: undefined,
        credentials: undefined,
      } as never);

      expect(result).toBe(true);
      expect(isPremiumEmail).toHaveBeenCalledWith("premium@example.com");
      expect(prisma.featureFlag.upsert).toHaveBeenCalledWith({
        where: { userId: "user-1" },
        update: {
          isPremium: true,
          aiChat: true,
          aiAutoExtract: true,
          aiRecap: true,
          multiPatient: true,
          unlimitedMembers: true,
          maxPatients: 10,
        },
        create: {
          userId: "user-1",
          isPremium: true,
          aiChat: true,
          aiAutoExtract: true,
          aiRecap: true,
          multiPatient: true,
          unlimitedMembers: true,
          maxPatients: 10,
        },
      });
    });

    it("does not provision premium status for non-premium email", async () => {
      vi.mocked(prisma.whitelistEntry.findUnique).mockResolvedValue({
        id: "wl-1",
        email: "regular@example.com",
        approved: true,
        invitedForPatientId: null,
        invitedRole: null,
        invitedByUserId: null,
      } as never);
      vi.mocked(isPremiumEmail).mockReturnValue(false);

      const result = await signIn!({
        user: { id: "user-1", name: "Test", email: "regular@example.com" } as never,
        account: null,
        profile: undefined,
        email: undefined,
        credentials: undefined,
      } as never);

      expect(result).toBe(true);
      expect(prisma.featureFlag.upsert).not.toHaveBeenCalled();
    });

    it("does not provision premium if user has no id even for premium email", async () => {
      vi.mocked(prisma.whitelistEntry.findUnique).mockResolvedValue({
        id: "wl-1",
        email: "premium@example.com",
        approved: true,
        invitedForPatientId: null,
        invitedRole: null,
        invitedByUserId: null,
      } as never);
      vi.mocked(isPremiumEmail).mockReturnValue(true);

      const result = await signIn!({
        user: { id: undefined, name: "Test", email: "premium@example.com" } as never,
        account: null,
        profile: undefined,
        email: undefined,
        credentials: undefined,
      } as never);

      expect(result).toBe(true);
      expect(prisma.featureFlag.upsert).not.toHaveBeenCalled();
    });

    it("passes correct audit context with user id and email", async () => {
      vi.mocked(prisma.whitelistEntry.findUnique).mockResolvedValue({
        id: "wl-1",
        email: "test@example.com",
        approved: true,
        invitedForPatientId: null,
        invitedRole: null,
        invitedByUserId: null,
      } as never);
      vi.mocked(isPremiumEmail).mockReturnValue(false);

      await signIn!({
        user: { id: "user-42", name: "Test", email: "test@example.com" } as never,
        account: null,
        profile: undefined,
        email: undefined,
        credentials: undefined,
      } as never);

      expect(runWithAuditContext).toHaveBeenCalledWith(
        {
          userId: "user-42",
          userEmail: "test@example.com",
          source: "AUTH",
          requestPath: "/api/auth/callback",
        },
        expect.any(Function)
      );
    });

    it("passes null userId in audit context when user has no id", async () => {
      vi.mocked(prisma.whitelistEntry.findUnique).mockResolvedValue({
        id: "wl-1",
        email: "test@example.com",
        approved: true,
        invitedForPatientId: null,
        invitedRole: null,
        invitedByUserId: null,
      } as never);
      vi.mocked(isPremiumEmail).mockReturnValue(false);

      await signIn!({
        user: { id: undefined, name: "Test", email: "test@example.com" } as never,
        account: null,
        profile: undefined,
        email: undefined,
        credentials: undefined,
      } as never);

      expect(runWithAuditContext).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: null,
          userEmail: "test@example.com",
        }),
        expect.any(Function)
      );
    });

    it("handles both invitation auto-assign and premium provisioning together", async () => {
      vi.mocked(prisma.whitelistEntry.findUnique).mockResolvedValue({
        id: "wl-1",
        email: "premium@example.com",
        approved: true,
        invitedForPatientId: "patient-1",
        invitedRole: "EDITOR",
        invitedByUserId: "inviter-1",
      } as never);
      vi.mocked(prisma.userPatient.upsert).mockResolvedValue({} as never);
      vi.mocked(prisma.whitelistEntry.update).mockResolvedValue({} as never);
      vi.mocked(isPremiumEmail).mockReturnValue(true);
      vi.mocked(prisma.featureFlag.upsert).mockResolvedValue({} as never);

      const result = await signIn!({
        user: { id: "user-1", name: "Test", email: "premium@example.com" } as never,
        account: null,
        profile: undefined,
        email: undefined,
        credentials: undefined,
      } as never);

      expect(result).toBe(true);
      expect(prisma.userPatient.upsert).toHaveBeenCalled();
      expect(prisma.whitelistEntry.update).toHaveBeenCalled();
      expect(prisma.featureFlag.upsert).toHaveBeenCalled();
    });
  });

  describe("jwt callback", () => {
    it("sets token fields from user when user is present", async () => {
      const token = { id: undefined, email: undefined, name: undefined, picture: undefined };
      const user = {
        id: "user-1",
        email: "test@example.com",
        name: "Test User",
        image: "https://example.com/photo.jpg",
      };

      const result = await jwt!({
        token,
        user,
        account: null,
        trigger: "signIn",
      } as never);

      expect(result).toEqual(
        expect.objectContaining({
          id: "user-1",
          email: "test@example.com",
          name: "Test User",
          picture: "https://example.com/photo.jpg",
        })
      );
    });

    it("returns token unchanged when user is not present", async () => {
      const token = {
        id: "existing-id",
        email: "existing@example.com",
        name: "Existing",
        picture: "https://example.com/existing.jpg",
      };

      const result = await jwt!({
        token,
        account: null,
        trigger: "update",
      } as never);

      expect(result).toEqual(token);
    });

    it("sets token fields when user has null/undefined fields", async () => {
      const token = { id: undefined, email: undefined, name: undefined, picture: undefined };
      const user = {
        id: "user-2",
        email: null,
        name: null,
        image: null,
      };

      const result = await jwt!({
        token,
        user,
        account: null,
        trigger: "signIn",
      } as never);

      expect(result).toEqual(
        expect.objectContaining({
          id: "user-2",
          email: null,
          name: null,
          picture: null,
        })
      );
    });
  });

  describe("session callback", () => {
    it("sets session.user.id from token.id when session.user exists", async () => {
      const sessionObj = {
        user: { id: undefined, name: "Test", email: "test@example.com" },
        expires: "2025-12-31",
      };
      const token = { id: "user-1", email: "test@example.com" };

      const result = await session!({
        session: sessionObj,
        token,
        user: undefined,
      } as never);

      expect(result.user.id).toBe("user-1");
    });

    it("returns session unchanged when session.user is falsy", async () => {
      const sessionObj = {
        user: undefined,
        expires: "2025-12-31",
      };
      const token = { id: "user-1" };

      const result = await session!({
        session: sessionObj,
        token,
        user: undefined,
      } as never);

      expect(result).toEqual(sessionObj);
    });

    it("returns the session object", async () => {
      const sessionObj = {
        user: { id: "old-id", name: "Test", email: "test@example.com" },
        expires: "2025-12-31",
      };
      const token = { id: "new-id" };

      const result = await session!({
        session: sessionObj,
        token,
        user: undefined,
      } as never);

      expect(result).toBe(sessionObj);
      expect(result.user.id).toBe("new-id");
    });
  });

  describe("authOptions configuration", () => {
    it("uses jwt session strategy", () => {
      expect(authOptions.session?.strategy).toBe("jwt");
    });

    it("has custom signIn and error pages", () => {
      expect(authOptions.pages?.signIn).toBe("/es/login");
      expect(authOptions.pages?.error).toBe("/es/login");
    });

    it("has all three callbacks defined", () => {
      expect(authOptions.callbacks?.signIn).toBeDefined();
      expect(authOptions.callbacks?.jwt).toBeDefined();
      expect(authOptions.callbacks?.session).toBeDefined();
    });
  });
});
