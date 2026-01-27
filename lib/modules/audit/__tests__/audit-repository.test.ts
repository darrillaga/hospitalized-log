import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockCreate, mockFindMany, mockCount } = vi.hoisted(() => ({
  mockCreate: vi.fn(),
  mockFindMany: vi.fn(),
  mockCount: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    auditLog: {
      create: mockCreate,
      findMany: mockFindMany,
      count: mockCount,
    },
  },
}));

import { auditRepository } from "../repositories/audit.repository";

describe("audit.repository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("create", () => {
    it("delegates to prisma.auditLog.create", async () => {
      const data = {
        action: "CREATE" as const,
        entityType: "Note",
        entityId: "note-1",
        source: "COMMAND" as const,
      };
      mockCreate.mockResolvedValue({ id: "audit-1", ...data });

      const result = await auditRepository.create(data as any);

      expect(mockCreate).toHaveBeenCalledWith({ data });
      expect(result).toEqual({ id: "audit-1", ...data });
    });
  });

  describe("findMany", () => {
    it("returns paginated results with no filters", async () => {
      const logs = [{ id: "log-1" }, { id: "log-2" }];
      mockFindMany.mockResolvedValue(logs);
      mockCount.mockResolvedValue(2);

      const result = await auditRepository.findMany({});

      expect(mockFindMany).toHaveBeenCalledWith({
        where: {},
        orderBy: { timestamp: "desc" },
        skip: 0,
        take: 20,
      });
      expect(mockCount).toHaveBeenCalledWith({ where: {} });
      expect(result).toEqual({
        logs,
        total: 2,
        page: 1,
        limit: 20,
        totalPages: 1,
      });
    });

    it("applies all filters to where clause", async () => {
      mockFindMany.mockResolvedValue([]);
      mockCount.mockResolvedValue(0);

      const startDate = new Date("2024-01-01T00:00:00.000Z");
      const endDate = new Date("2024-12-31T23:59:59.999Z");

      await auditRepository.findMany({
        userId: "user-1",
        entityType: "Note",
        entityId: "note-1",
        patientId: "patient-1",
        action: "CREATE" as any,
        source: "COMMAND" as any,
        startDate,
        endDate,
        page: 1,
        limit: 10,
      });

      expect(mockFindMany).toHaveBeenCalledWith({
        where: {
          userId: "user-1",
          entityType: "Note",
          entityId: "note-1",
          patientId: "patient-1",
          action: "CREATE",
          source: "COMMAND",
          timestamp: {
            gte: startDate,
            lte: endDate,
          },
        },
        orderBy: { timestamp: "desc" },
        skip: 0,
        take: 10,
      });
    });

    it("calculates correct skip for pagination", async () => {
      mockFindMany.mockResolvedValue([]);
      mockCount.mockResolvedValue(50);

      const result = await auditRepository.findMany({
        page: 3,
        limit: 10,
      });

      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 20,
          take: 10,
        })
      );
      expect(result.page).toBe(3);
      expect(result.limit).toBe(10);
      expect(result.total).toBe(50);
      expect(result.totalPages).toBe(5);
    });

    it("applies only startDate when endDate is not provided", async () => {
      mockFindMany.mockResolvedValue([]);
      mockCount.mockResolvedValue(0);

      const startDate = new Date("2024-06-01T00:00:00.000Z");

      await auditRepository.findMany({ startDate });

      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            timestamp: {
              gte: startDate,
            },
          },
        })
      );
    });

    it("applies only endDate when startDate is not provided", async () => {
      mockFindMany.mockResolvedValue([]);
      mockCount.mockResolvedValue(0);

      const endDate = new Date("2024-12-31T23:59:59.999Z");

      await auditRepository.findMany({ endDate });

      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            timestamp: {
              lte: endDate,
            },
          },
        })
      );
    });

    it("applies both startDate and endDate", async () => {
      mockFindMany.mockResolvedValue([]);
      mockCount.mockResolvedValue(0);

      const startDate = new Date("2024-01-01T00:00:00.000Z");
      const endDate = new Date("2024-12-31T23:59:59.999Z");

      await auditRepository.findMany({ startDate, endDate });

      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            timestamp: {
              gte: startDate,
              lte: endDate,
            },
          },
        })
      );
    });

    it("uses default page=1 and limit=20 when not specified", async () => {
      mockFindMany.mockResolvedValue([]);
      mockCount.mockResolvedValue(0);

      const result = await auditRepository.findMany({});

      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 20,
        })
      );
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
    });

    it("calculates totalPages correctly with ceiling division", async () => {
      mockFindMany.mockResolvedValue([]);
      mockCount.mockResolvedValue(21);

      const result = await auditRepository.findMany({ limit: 10 });

      expect(result.totalPages).toBe(3); // ceil(21 / 10) = 3
    });

    it("returns totalPages=0 when there are no results", async () => {
      mockFindMany.mockResolvedValue([]);
      mockCount.mockResolvedValue(0);

      const result = await auditRepository.findMany({});

      expect(result.totalPages).toBe(0); // ceil(0 / 20) = 0
    });
  });
});
