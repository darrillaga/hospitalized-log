import { describe, it, expect, vi, beforeEach } from "vitest";

// Capture the extension config passed to Prisma.defineExtension
let capturedExtensionConfig: any = null;

vi.mock("@prisma/client", () => ({
  Prisma: {
    defineExtension: (config: any) => {
      capturedExtensionConfig = config;
      return config;
    },
  },
  PrismaClient: vi.fn(),
}));

const mockWriteAuditLog = vi.fn();
const mockShouldSkipModel = vi.fn();

vi.mock("../services/audit-writer.service", () => ({
  writeAuditLog: (...args: any[]) => mockWriteAuditLog(...args),
  shouldSkipModel: (...args: any[]) => mockShouldSkipModel(...args),
}));

import { createAuditExtension } from "../extensions/audit.extension";

describe("audit.extension", () => {
  let interceptors: any;
  let mockBasePrisma: any;
  let mockQuery: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    capturedExtensionConfig = null;

    mockQuery = vi.fn();
    mockBasePrisma = {
      note: {
        findUnique: vi.fn(),
      },
    };

    createAuditExtension(mockBasePrisma as any);
    interceptors = capturedExtensionConfig.query.$allModels;
  });

  describe("create", () => {
    it("skips audit logging for skipped models", async () => {
      mockShouldSkipModel.mockReturnValue(true);
      mockQuery.mockResolvedValue({ id: "1" });

      const result = await interceptors.create({
        model: "AuditLog",
        args: { data: { name: "test" } },
        query: mockQuery,
      });

      expect(result).toEqual({ id: "1" });
      expect(mockQuery).toHaveBeenCalledWith({ data: { name: "test" } });
      expect(mockWriteAuditLog).not.toHaveBeenCalled();
    });

    it("writes audit log for create with id in result", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockQuery.mockResolvedValue({ id: "note-1", content: "hello" });

      const result = await interceptors.create({
        model: "Note",
        args: { data: { content: "hello" } },
        query: mockQuery,
      });

      expect(result).toEqual({ id: "note-1", content: "hello" });
      expect(mockWriteAuditLog).toHaveBeenCalledWith({
        action: "CREATE",
        entityType: "Note",
        entityId: "note-1",
        dataAfter: { id: "note-1", content: "hello" },
      });
    });

    it("does not write audit log when result has no id", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockQuery.mockResolvedValue({ content: "no-id" });

      await interceptors.create({
        model: "Note",
        args: { data: { content: "no-id" } },
        query: mockQuery,
      });

      expect(mockWriteAuditLog).not.toHaveBeenCalled();
    });
  });

  describe("update", () => {
    it("skips audit logging for skipped models", async () => {
      mockShouldSkipModel.mockReturnValue(true);
      mockQuery.mockResolvedValue({ id: "1" });

      const result = await interceptors.update({
        model: "Session",
        args: { where: { id: "1" }, data: {} },
        query: mockQuery,
      });

      expect(result).toEqual({ id: "1" });
      expect(mockWriteAuditLog).not.toHaveBeenCalled();
    });

    it("fetches before state and writes audit log for update", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockBasePrisma.note.findUnique.mockResolvedValue({
        id: "note-1",
        content: "old",
      });
      mockQuery.mockResolvedValue({ id: "note-1", content: "new" });

      const result = await interceptors.update({
        model: "Note",
        args: { where: { id: "note-1" }, data: { content: "new" } },
        query: mockQuery,
      });

      expect(result).toEqual({ id: "note-1", content: "new" });
      expect(mockBasePrisma.note.findUnique).toHaveBeenCalledWith({
        where: { id: "note-1" },
      });
      expect(mockWriteAuditLog).toHaveBeenCalledWith({
        action: "UPDATE",
        entityType: "Note",
        entityId: "note-1",
        dataBefore: { id: "note-1", content: "old" },
        dataAfter: { id: "note-1", content: "new" },
      });
    });

    it("falls back to args.where.id when result has no id", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockBasePrisma.note.findUnique.mockResolvedValue(null);
      mockQuery.mockResolvedValue({ content: "updated" });

      await interceptors.update({
        model: "Note",
        args: { where: { id: "note-1" }, data: { content: "updated" } },
        query: mockQuery,
      });

      expect(mockWriteAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          entityId: "note-1",
        })
      );
    });

    it("continues when findUnique throws", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockBasePrisma.note.findUnique.mockRejectedValue(new Error("DB error"));
      mockQuery.mockResolvedValue({ id: "note-1", content: "new" });

      const result = await interceptors.update({
        model: "Note",
        args: { where: { id: "note-1" }, data: { content: "new" } },
        query: mockQuery,
      });

      expect(result).toEqual({ id: "note-1", content: "new" });
      expect(mockWriteAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          dataBefore: null,
        })
      );
    });
  });

  describe("delete", () => {
    it("skips audit logging for skipped models", async () => {
      mockShouldSkipModel.mockReturnValue(true);
      mockQuery.mockResolvedValue({ id: "1" });

      await interceptors.delete({
        model: "VerificationToken",
        args: { where: { id: "1" } },
        query: mockQuery,
      });

      expect(mockWriteAuditLog).not.toHaveBeenCalled();
    });

    it("fetches before state and writes audit log for delete", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockBasePrisma.note.findUnique.mockResolvedValue({
        id: "note-1",
        content: "to-delete",
      });
      mockQuery.mockResolvedValue({ id: "note-1" });

      const result = await interceptors.delete({
        model: "Note",
        args: { where: { id: "note-1" } },
        query: mockQuery,
      });

      expect(result).toEqual({ id: "note-1" });
      expect(mockWriteAuditLog).toHaveBeenCalledWith({
        action: "DELETE",
        entityType: "Note",
        entityId: "note-1",
        dataBefore: { id: "note-1", content: "to-delete" },
      });
    });

    it("uses args.where.id as fallback when dataBefore has no id", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockBasePrisma.note.findUnique.mockResolvedValue(null);
      mockQuery.mockResolvedValue({});

      await interceptors.delete({
        model: "Note",
        args: { where: { id: "note-1" } },
        query: mockQuery,
      });

      expect(mockWriteAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          entityId: "note-1",
        })
      );
    });

    it("continues when findUnique throws", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockBasePrisma.note.findUnique.mockRejectedValue(new Error("DB error"));
      mockQuery.mockResolvedValue({ id: "note-1" });

      const result = await interceptors.delete({
        model: "Note",
        args: { where: { id: "note-1" } },
        query: mockQuery,
      });

      expect(result).toEqual({ id: "note-1" });
      expect(mockWriteAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          dataBefore: null,
        })
      );
    });
  });

  describe("upsert", () => {
    it("skips audit logging for skipped models", async () => {
      mockShouldSkipModel.mockReturnValue(true);
      mockQuery.mockResolvedValue({ id: "1" });

      await interceptors.upsert({
        model: "Account",
        args: { where: { id: "1" }, create: {}, update: {} },
        query: mockQuery,
      });

      expect(mockWriteAuditLog).not.toHaveBeenCalled();
    });

    it("writes CREATE when record does not exist (upsert inserts)", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockBasePrisma.note.findUnique.mockResolvedValue(null);
      mockQuery.mockResolvedValue({ id: "note-1", content: "created" });

      await interceptors.upsert({
        model: "Note",
        args: {
          where: { id: "note-1" },
          create: { content: "created" },
          update: { content: "updated" },
        },
        query: mockQuery,
      });

      expect(mockWriteAuditLog).toHaveBeenCalledWith({
        action: "CREATE",
        entityType: "Note",
        entityId: "note-1",
        dataBefore: null,
        dataAfter: { id: "note-1", content: "created" },
      });
    });

    it("writes UPDATE when record exists (upsert updates)", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockBasePrisma.note.findUnique.mockResolvedValue({
        id: "note-1",
        content: "old",
      });
      mockQuery.mockResolvedValue({ id: "note-1", content: "updated" });

      await interceptors.upsert({
        model: "Note",
        args: {
          where: { id: "note-1" },
          create: { content: "created" },
          update: { content: "updated" },
        },
        query: mockQuery,
      });

      expect(mockWriteAuditLog).toHaveBeenCalledWith({
        action: "UPDATE",
        entityType: "Note",
        entityId: "note-1",
        dataBefore: { id: "note-1", content: "old" },
        dataAfter: { id: "note-1", content: "updated" },
      });
    });

    it("continues when findUnique throws during upsert", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockBasePrisma.note.findUnique.mockRejectedValue(new Error("DB error"));
      mockQuery.mockResolvedValue({ id: "note-1", content: "result" });

      const result = await interceptors.upsert({
        model: "Note",
        args: {
          where: { id: "note-1" },
          create: { content: "result" },
          update: { content: "result" },
        },
        query: mockQuery,
      });

      expect(result).toEqual({ id: "note-1", content: "result" });
      // existing is null due to catch, so action should be CREATE
      expect(mockWriteAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          action: "CREATE",
          dataBefore: null,
        })
      );
    });

    it("does not write audit log when upsert result has no id", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockBasePrisma.note.findUnique.mockResolvedValue(null);
      mockQuery.mockResolvedValue({ content: "no-id" });

      await interceptors.upsert({
        model: "Note",
        args: {
          where: { id: "note-1" },
          create: { content: "no-id" },
          update: {},
        },
        query: mockQuery,
      });

      expect(mockWriteAuditLog).not.toHaveBeenCalled();
    });
  });

  describe("createMany", () => {
    it("skips audit logging for skipped models", async () => {
      mockShouldSkipModel.mockReturnValue(true);
      mockQuery.mockResolvedValue({ count: 3 });

      await interceptors.createMany({
        model: "Session",
        args: { data: [{ name: "a" }, { name: "b" }, { name: "c" }] },
        query: mockQuery,
      });

      expect(mockWriteAuditLog).not.toHaveBeenCalled();
    });

    it("writes batch audit log for createMany", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockQuery.mockResolvedValue({ count: 2 });

      const args = { data: [{ content: "a" }, { content: "b" }] };
      await interceptors.createMany({
        model: "Note",
        args,
        query: mockQuery,
      });

      expect(mockWriteAuditLog).toHaveBeenCalledWith({
        action: "CREATE",
        entityType: "Note",
        entityId: "batch:2",
        dataAfter: { count: 2, data: args.data },
      });
    });

    it("uses count 0 when result has no count", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockQuery.mockResolvedValue({});

      await interceptors.createMany({
        model: "Note",
        args: { data: [] },
        query: mockQuery,
      });

      expect(mockWriteAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          entityId: "batch:0",
        })
      );
    });
  });

  describe("updateMany", () => {
    it("skips audit logging for skipped models", async () => {
      mockShouldSkipModel.mockReturnValue(true);
      mockQuery.mockResolvedValue({ count: 1 });

      await interceptors.updateMany({
        model: "Account",
        args: { where: {}, data: {} },
        query: mockQuery,
      });

      expect(mockWriteAuditLog).not.toHaveBeenCalled();
    });

    it("uses count 0 when result has no count", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockQuery.mockResolvedValue({});

      await interceptors.updateMany({
        model: "Note",
        args: { where: {}, data: {} },
        query: mockQuery,
      });

      expect(mockWriteAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          entityId: "batch:0",
        })
      );
    });

    it("writes batch audit log for updateMany", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockQuery.mockResolvedValue({ count: 5 });

      const args = {
        where: { status: "DRAFT" },
        data: { status: "PUBLISHED" },
      };
      await interceptors.updateMany({
        model: "Note",
        args,
        query: mockQuery,
      });

      expect(mockWriteAuditLog).toHaveBeenCalledWith({
        action: "UPDATE",
        entityType: "Note",
        entityId: "batch:5",
        dataAfter: { count: 5, where: args.where, data: args.data },
      });
    });
  });

  describe("deleteMany", () => {
    it("skips audit logging for skipped models", async () => {
      mockShouldSkipModel.mockReturnValue(true);
      mockQuery.mockResolvedValue({ count: 2 });

      await interceptors.deleteMany({
        model: "VerificationToken",
        args: { where: {} },
        query: mockQuery,
      });

      expect(mockWriteAuditLog).not.toHaveBeenCalled();
    });

    it("writes batch audit log for deleteMany", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockQuery.mockResolvedValue({ count: 3 });

      const args = { where: { status: "ARCHIVED" } };
      await interceptors.deleteMany({
        model: "Note",
        args,
        query: mockQuery,
      });

      expect(mockWriteAuditLog).toHaveBeenCalledWith({
        action: "DELETE",
        entityType: "Note",
        entityId: "batch:3",
        dataBefore: { count: 3, where: args.where },
      });
    });

    it("uses count 0 when result has no count", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockQuery.mockResolvedValue({});

      await interceptors.deleteMany({
        model: "Note",
        args: { where: {} },
        query: mockQuery,
      });

      expect(mockWriteAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          entityId: "batch:0",
        })
      );
    });
  });

  describe("delegate not found", () => {
    it("skips findUnique when model delegate does not exist on basePrisma", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockQuery.mockResolvedValue({ id: "item-1", content: "updated" });

      // "Unknown" model -> basePrisma["unknown"] is undefined -> delegate?.findUnique is skipped
      await interceptors.update({
        model: "Unknown",
        args: { where: { id: "item-1" }, data: { content: "updated" } },
        query: mockQuery,
      });

      expect(mockWriteAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          action: "UPDATE",
          entityId: "item-1",
          dataBefore: null,
        })
      );
    });

    it("skips findUnique in delete when model delegate does not exist", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockQuery.mockResolvedValue({ id: "item-1" });

      await interceptors.delete({
        model: "Unknown",
        args: { where: { id: "item-1" } },
        query: mockQuery,
      });

      expect(mockWriteAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          action: "DELETE",
          dataBefore: null,
        })
      );
    });

    it("skips findUnique in upsert when model delegate does not exist", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockQuery.mockResolvedValue({ id: "item-1", content: "new" });

      await interceptors.upsert({
        model: "Unknown",
        args: {
          where: { id: "item-1" },
          create: { content: "new" },
          update: { content: "new" },
        },
        query: mockQuery,
      });

      expect(mockWriteAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          action: "CREATE",
          dataBefore: null,
        })
      );
    });
  });

  describe("model name casing", () => {
    it("converts model name to lowercase first char for basePrisma delegate", async () => {
      mockShouldSkipModel.mockReturnValue(false);
      mockBasePrisma.note.findUnique.mockResolvedValue({ id: "note-1" });
      mockQuery.mockResolvedValue({ id: "note-1", content: "updated" });

      await interceptors.update({
        model: "Note",
        args: { where: { id: "note-1" }, data: { content: "updated" } },
        query: mockQuery,
      });

      // Verifies that basePrisma["note"].findUnique was called (lowercased first char of "Note")
      expect(mockBasePrisma.note.findUnique).toHaveBeenCalled();
    });
  });
});
