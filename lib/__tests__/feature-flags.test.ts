import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getUserFeatures,
  hasFeature,
  getPremiumFeatureDescriptions,
  getFeatureFlags,
  canAddPatient,
  canAddMember,
  setFeatureFlag,
  setPremiumStatus,
} from "../feature-flags";
import { prisma } from "../db";

// Mock the database
vi.mock("../db", () => ({
  prisma: {
    featureFlag: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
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

  describe("getFeatureFlags", () => {
    it("returns flags when they exist", async () => {
      const mockFlags = { id: "ff-1", userId: "user-1", isPremium: true };
      vi.mocked(prisma.featureFlag.findUnique).mockResolvedValue(mockFlags as never);

      const result = await getFeatureFlags("user-1");
      expect(result).toEqual(mockFlags);
      expect(prisma.featureFlag.findUnique).toHaveBeenCalledWith({
        where: { userId: "user-1" },
      });
    });

    it("returns null when no flags exist", async () => {
      vi.mocked(prisma.featureFlag.findUnique).mockResolvedValue(null);

      const result = await getFeatureFlags("user-1");
      expect(result).toBeNull();
    });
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
        aiMedicationAnalysis: true,
        multiPatient: true,
        unlimitedMembers: false,
        chatImport: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await getUserFeatures("user-123");

      expect(result.isPremium).toBe(true);
      expect(result.flags.aiChat).toBe(true);
      expect(result.limits.maxPatients).toBe(10);
      expect(result.limits.maxMembersPerPatient).toBe(10); // not unlimited
      expect(result.limits.dataRetentionDays).toBe(365 * 5);
    });

    it("returns premium limits with unlimited members", async () => {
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
        aiMedicationAnalysis: true,
        multiPatient: true,
        unlimitedMembers: true,
        chatImport: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await getUserFeatures("user-123");

      expect(result.isPremium).toBe(true);
      expect(result.flags.unlimitedMembers).toBe(true);
      expect(result.limits.maxMembersPerPatient).toBe(100); // premium unlimited
    });

    it("returns premium with no premiumUntil (lifetime)", async () => {
      vi.mocked(prisma.featureFlag.findUnique).mockResolvedValue({
        id: "ff-1",
        userId: "user-123",
        isPremium: true,
        premiumUntil: null,
        maxPatients: 10,
        aiChat: true,
        aiAutoExtract: false,
        aiRecap: false,
        aiMedicationAnalysis: false,
        multiPatient: false,
        unlimitedMembers: false,
        chatImport: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await getUserFeatures("user-123");
      expect(result.isPremium).toBe(true);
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
        aiMedicationAnalysis: true,
        multiPatient: true,
        unlimitedMembers: false,
        chatImport: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await getUserFeatures("user-123");

      expect(result.isPremium).toBe(false);
      expect(result.limits.maxPatients).toBe(1); // Free tier limit
      expect(result.limits.dataRetentionDays).toBe(90);
    });

    it("returns free tier maxPatients when not premium and maxPatients is 0", async () => {
      vi.mocked(prisma.featureFlag.findUnique).mockResolvedValue({
        id: "ff-1",
        userId: "user-123",
        isPremium: false,
        premiumUntil: null,
        maxPatients: 0,
        aiChat: false,
        aiAutoExtract: false,
        aiRecap: false,
        aiMedicationAnalysis: false,
        multiPatient: false,
        unlimitedMembers: false,
        chatImport: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await getUserFeatures("user-123");
      expect(result.isPremium).toBe(false);
      expect(result.limits.maxPatients).toBe(1); // 0 || 1 = 1, then Math.min(1, 1) = 1
    });

    it("caps free tier maxPatients to 1", async () => {
      vi.mocked(prisma.featureFlag.findUnique).mockResolvedValue({
        id: "ff-1",
        userId: "user-123",
        isPremium: false,
        premiumUntil: null,
        maxPatients: 5,
        aiChat: false,
        aiAutoExtract: false,
        aiRecap: false,
        aiMedicationAnalysis: false,
        multiPatient: false,
        unlimitedMembers: false,
        chatImport: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await getUserFeatures("user-123");
      expect(result.limits.maxPatients).toBe(1); // capped to free tier
    });

    it("uses default maxPatients for premium when maxPatients is 0", async () => {
      const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      vi.mocked(prisma.featureFlag.findUnique).mockResolvedValue({
        id: "ff-1",
        userId: "user-123",
        isPremium: true,
        premiumUntil: futureDate,
        maxPatients: 0,
        aiChat: true,
        aiAutoExtract: true,
        aiRecap: true,
        aiMedicationAnalysis: false,
        multiPatient: false,
        unlimitedMembers: false,
        chatImport: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await getUserFeatures("user-123");
      expect(result.limits.maxPatients).toBe(10); // premium default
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
        aiMedicationAnalysis: false,
        multiPatient: false,
        unlimitedMembers: false,
        chatImport: false,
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
        aiMedicationAnalysis: false,
        multiPatient: false,
        unlimitedMembers: false,
        chatImport: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await hasFeature("user-123", "aiChat");

      expect(result).toBe(false);
    });
  });

  describe("canAddPatient", () => {
    it("returns canAdd true when under limit", async () => {
      vi.mocked(prisma.featureFlag.findUnique).mockResolvedValue(null);
      vi.mocked(prisma.userPatient.count).mockResolvedValue(0);

      const result = await canAddPatient("user-1");
      expect(result).toEqual({
        canAdd: true,
        currentCount: 0,
        maxAllowed: 1,
      });
    });

    it("returns canAdd false when at limit", async () => {
      vi.mocked(prisma.featureFlag.findUnique).mockResolvedValue(null);
      vi.mocked(prisma.userPatient.count).mockResolvedValue(1);

      const result = await canAddPatient("user-1");
      expect(result).toEqual({
        canAdd: false,
        currentCount: 1,
        maxAllowed: 1,
      });
    });
  });

  describe("canAddMember", () => {
    it("returns canAdd true when under limit", async () => {
      vi.mocked(prisma.featureFlag.findUnique).mockResolvedValue(null);
      vi.mocked(prisma.userPatient.count).mockResolvedValue(3);

      const result = await canAddMember("user-1", "patient-1");
      expect(result).toEqual({
        canAdd: true,
        currentCount: 3,
        maxAllowed: 10,
      });
    });

    it("returns canAdd false when at limit", async () => {
      vi.mocked(prisma.featureFlag.findUnique).mockResolvedValue(null);
      vi.mocked(prisma.userPatient.count).mockResolvedValue(10);

      const result = await canAddMember("user-1", "patient-1");
      expect(result).toEqual({
        canAdd: false,
        currentCount: 10,
        maxAllowed: 10,
      });
    });
  });

  describe("setFeatureFlag", () => {
    it("upserts feature flag", async () => {
      const mockResult = { id: "ff-1", userId: "user-1", aiChat: true };
      vi.mocked(prisma.featureFlag.upsert).mockResolvedValue(mockResult as never);

      const result = await setFeatureFlag("user-1", "aiChat", true);
      expect(result).toEqual(mockResult);
      expect(prisma.featureFlag.upsert).toHaveBeenCalledWith({
        where: { userId: "user-1" },
        update: { aiChat: true },
        create: { userId: "user-1", aiChat: true },
      });
    });

    it("disables feature flag", async () => {
      const mockResult = { id: "ff-1", userId: "user-1", aiChat: false };
      vi.mocked(prisma.featureFlag.upsert).mockResolvedValue(mockResult as never);

      const result = await setFeatureFlag("user-1", "aiChat", false);
      expect(result).toEqual(mockResult);
    });
  });

  describe("setPremiumStatus", () => {
    it("enables premium with all features", async () => {
      const mockResult = { id: "ff-1", userId: "user-1", isPremium: true };
      vi.mocked(prisma.featureFlag.upsert).mockResolvedValue(mockResult as never);

      const result = await setPremiumStatus("user-1", true);
      expect(result).toEqual(mockResult);
      expect(prisma.featureFlag.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: "user-1" },
          update: expect.objectContaining({
            isPremium: true,
            aiChat: true,
            multiPatient: true,
          }),
          create: expect.objectContaining({
            userId: "user-1",
            isPremium: true,
            aiChat: true,
          }),
        })
      );
    });

    it("enables premium with specific date", async () => {
      const premiumUntil = new Date("2025-12-31");
      const mockResult = { id: "ff-1", userId: "user-1", isPremium: true, premiumUntil };
      vi.mocked(prisma.featureFlag.upsert).mockResolvedValue(mockResult as never);

      const result = await setPremiumStatus("user-1", true, premiumUntil);
      expect(result).toEqual(mockResult);
      expect(prisma.featureFlag.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          update: expect.objectContaining({
            premiumUntil,
          }),
        })
      );
    });

    it("disables premium", async () => {
      const mockResult = { id: "ff-1", userId: "user-1", isPremium: false };
      vi.mocked(prisma.featureFlag.upsert).mockResolvedValue(mockResult as never);

      const result = await setPremiumStatus("user-1", false);
      expect(result).toEqual(mockResult);
      expect(prisma.featureFlag.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          update: expect.objectContaining({
            isPremium: false,
            premiumUntil: null,
          }),
        })
      );
    });
  });

  describe("getPremiumFeatureDescriptions", () => {
    it("returns all feature descriptions", () => {
      const descriptions = getPremiumFeatureDescriptions();

      expect(descriptions).toHaveProperty("aiChat");
      expect(descriptions).toHaveProperty("aiAutoExtract");
      expect(descriptions).toHaveProperty("aiRecap");
      expect(descriptions).toHaveProperty("multiPatient");
      expect(descriptions).toHaveProperty("unlimitedMembers");
      expect(descriptions).toHaveProperty("aiMedicationAnalysis");
      expect(descriptions).toHaveProperty("chatImport");

      expect(descriptions.aiChat.title).toBe("Asistente IA");
      expect(descriptions.chatImport.title).toBe("Importar Chats");
    });
  });
});
