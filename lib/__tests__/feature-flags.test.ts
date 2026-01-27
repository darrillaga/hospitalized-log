import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getUserFeatures,
  hasFeature,
  getPremiumFeatureDescriptions,
} from "../feature-flags";
import { prisma } from "../db";

// Mock the database
vi.mock("../db", () => ({
  prisma: {
    featureFlag: {
      findUnique: vi.fn(),
    },
    userPatient: {
      count: vi.fn(),
    },
  },
}));

describe("feature-flags", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getUserFeatures", () => {
    it("returns free tier defaults when no flags exist", async () => {
      vi.mocked(prisma.featureFlag.findUnique).mockResolvedValue(null);

      const result = await getUserFeatures("user-123");

      expect(result).toEqual({
        flags: {},
        limits: {
          maxPatients: 1,
          maxMembersPerPatient: 10,
          dataRetentionDays: 90,
        },
        isPremium: false,
        premiumUntil: null,
      });
    });

    it("returns premium features when user has valid premium", async () => {
      const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      vi.mocked(prisma.featureFlag.findUnique).mockResolvedValue({
        id: "ff-1",
        userId: "user-123",
        isPremium: true,
        premiumUntil: futureDate,
        maxPatients: 10,
        aiChat: true,
        aiAutoExtract: true,
        aiRecap: true,
        whatsappNotifications: true,
        multiPatient: true,
        unlimitedMembers: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await getUserFeatures("user-123");

      expect(result.isPremium).toBe(true);
      expect(result.flags.aiChat).toBe(true);
      expect(result.limits.maxPatients).toBe(10);
    });

    it("returns free tier when premium has expired", async () => {
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
      vi.mocked(prisma.featureFlag.findUnique).mockResolvedValue({
        id: "ff-1",
        userId: "user-123",
        isPremium: true,
        premiumUntil: pastDate,
        maxPatients: 10,
        aiChat: true,
        aiAutoExtract: true,
        aiRecap: true,
        whatsappNotifications: true,
        multiPatient: true,
        unlimitedMembers: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await getUserFeatures("user-123");

      expect(result.isPremium).toBe(false);
      expect(result.limits.maxPatients).toBe(1); // Free tier limit
    });
  });

  describe("hasFeature", () => {
    it("returns false when user has no flags", async () => {
      vi.mocked(prisma.featureFlag.findUnique).mockResolvedValue(null);

      const result = await hasFeature("user-123", "aiChat");

      expect(result).toBe(false);
    });

    it("returns true when feature is enabled", async () => {
      vi.mocked(prisma.featureFlag.findUnique).mockResolvedValue({
        id: "ff-1",
        userId: "user-123",
        isPremium: true,
        premiumUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        maxPatients: 10,
        aiChat: true,
        aiAutoExtract: false,
        aiRecap: false,
        whatsappNotifications: false,
        multiPatient: false,
        unlimitedMembers: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await hasFeature("user-123", "aiChat");

      expect(result).toBe(true);
    });

    it("returns false when feature is disabled", async () => {
      vi.mocked(prisma.featureFlag.findUnique).mockResolvedValue({
        id: "ff-1",
        userId: "user-123",
        isPremium: true,
        premiumUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        maxPatients: 10,
        aiChat: false,
        aiAutoExtract: false,
        aiRecap: false,
        whatsappNotifications: false,
        multiPatient: false,
        unlimitedMembers: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await hasFeature("user-123", "aiChat");

      expect(result).toBe(false);
    });
  });

  describe("getPremiumFeatureDescriptions", () => {
    it("returns all feature descriptions", () => {
      const descriptions = getPremiumFeatureDescriptions();

      expect(descriptions).toHaveProperty("aiChat");
      expect(descriptions).toHaveProperty("aiAutoExtract");
      expect(descriptions).toHaveProperty("aiRecap");
      expect(descriptions).toHaveProperty("whatsappNotifications");
      expect(descriptions).toHaveProperty("multiPatient");
      expect(descriptions).toHaveProperty("unlimitedMembers");

      expect(descriptions.aiChat.title).toBe("Asistente IA");
    });
  });
});
