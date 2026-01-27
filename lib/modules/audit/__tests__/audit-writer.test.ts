import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockGetAuditContext, mockCreate } = vi.hoisted(() => ({
  mockGetAuditContext: vi.fn(),
  mockCreate: vi.fn(),
}));

vi.mock("../services/audit-context.service", () => ({
  getAuditContext: mockGetAuditContext,
}));

vi.mock("@/lib/db", () => ({
  prismaBase: {
    auditLog: {
      create: mockCreate,
    },
  },
}));

import { shouldSkipModel, writeAuditLog, AuditLogEntry } from "../services/audit-writer.service";

describe("audit-writer.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCreate.mockResolvedValue({});
  });

  describe("shouldSkipModel", () => {
    it.each(["AuditLog", "Session", "Account", "VerificationToken"])(
      "returns true for skipped model: %s",
      (model) => {
        expect(shouldSkipModel(model)).toBe(true);
      }
    );

    it.each(["User", "Patient", "Note", "Appointment"])(
      "returns false for non-skipped model: %s",
      (model) => {
        expect(shouldSkipModel(model)).toBe(false);
      }
    );
  });

  describe("writeAuditLog", () => {
    it("writes audit log with full audit context", async () => {
      mockGetAuditContext.mockReturnValue({
        userId: "user-1",
        userEmail: "user@example.com",
        source: "COMMAND",
        patientId: "patient-1",
        ipAddress: "127.0.0.1",
        userAgent: "TestAgent/1.0",
        requestPath: "/api/test",
      });

      const entry: AuditLogEntry = {
        action: "CREATE" as never,
        entityType: "Note",
        entityId: "note-1",
        dataAfter: { id: "note-1", content: "hello" },
      };

      writeAuditLog(entry);

      // Wait for the fire-and-forget promise chain
      await vi.waitFor(() => {
        expect(mockCreate).toHaveBeenCalledTimes(1);
      });

      expect(mockCreate).toHaveBeenCalledWith({
        data: {
          userId: "user-1",
          userEmail: "user@example.com",
          source: "COMMAND",
          action: "CREATE",
          entityType: "Note",
          entityId: "note-1",
          patientId: "patient-1",
          dataBefore: undefined,
          dataAfter: { id: "note-1", content: "hello" },
          ipAddress: "127.0.0.1",
          userAgent: "TestAgent/1.0",
          requestPath: "/api/test",
        },
      });
    });

    it("writes audit log without audit context (null)", async () => {
      mockGetAuditContext.mockReturnValue(undefined);

      const entry: AuditLogEntry = {
        action: "CREATE" as never,
        entityType: "Note",
        entityId: "note-1",
        dataAfter: { id: "note-1" },
      };

      writeAuditLog(entry);

      await vi.waitFor(() => {
        expect(mockCreate).toHaveBeenCalledTimes(1);
      });

      expect(mockCreate).toHaveBeenCalledWith({
        data: {
          userId: null,
          userEmail: null,
          source: "SYSTEM",
          action: "CREATE",
          entityType: "Note",
          entityId: "note-1",
          patientId: null,
          dataBefore: undefined,
          dataAfter: { id: "note-1" },
          ipAddress: null,
          userAgent: null,
          requestPath: null,
        },
      });
    });

    it("handles import failure gracefully (catch path)", async () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      // Override the mock to simulate import failure
      vi.doMock("@/lib/db", () => {
        throw new Error("Module not found");
      });

      // Re-import to pick up the doMock
      const { writeAuditLog: writeAuditLogFresh } = await import(
        "../services/audit-writer.service"
      );

      mockGetAuditContext.mockReturnValue(undefined);

      writeAuditLogFresh({
        action: "CREATE" as never,
        entityType: "Note",
        entityId: "note-1",
      });

      // Give the promise chain a tick to settle
      await new Promise((r) => setTimeout(r, 50));

      // Restore the original mock for subsequent tests
      vi.doMock("@/lib/db", () => ({
        prismaBase: {
          auditLog: {
            create: mockCreate,
          },
        },
      }));

      consoleSpy.mockRestore();
    });

    it("handles create failure gracefully (catch path)", async () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      mockGetAuditContext.mockReturnValue(undefined);
      mockCreate.mockRejectedValue(new Error("DB connection lost"));

      const entry: AuditLogEntry = {
        action: "CREATE" as never,
        entityType: "Note",
        entityId: "note-1",
      };

      writeAuditLog(entry);

      await vi.waitFor(() => {
        expect(consoleSpy).toHaveBeenCalledWith(
          "Failed to write audit log:",
          expect.any(Error)
        );
      });

      consoleSpy.mockRestore();
    });

    it("extracts patientId from dataAfter", async () => {
      mockGetAuditContext.mockReturnValue({
        userId: "user-1",
        userEmail: null,
        source: "API",
      });

      const entry: AuditLogEntry = {
        action: "CREATE" as never,
        entityType: "Note",
        entityId: "note-1",
        dataAfter: { id: "note-1", patientId: "patient-from-after" },
      };

      writeAuditLog(entry);

      await vi.waitFor(() => {
        expect(mockCreate).toHaveBeenCalledTimes(1);
      });

      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            patientId: "patient-from-after",
          }),
        })
      );
    });

    it("extracts patientId from dataBefore when dataAfter has none", async () => {
      mockGetAuditContext.mockReturnValue({
        userId: "user-1",
        userEmail: null,
        source: "API",
      });

      const entry: AuditLogEntry = {
        action: "DELETE" as never,
        entityType: "Note",
        entityId: "note-1",
        dataBefore: { id: "note-1", patientId: "patient-from-before" },
      };

      writeAuditLog(entry);

      await vi.waitFor(() => {
        expect(mockCreate).toHaveBeenCalledTimes(1);
      });

      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            patientId: "patient-from-before",
          }),
        })
      );
    });

    it("sanitizes sensitive fields in dataAfter", async () => {
      mockGetAuditContext.mockReturnValue(undefined);

      const entry: AuditLogEntry = {
        action: "CREATE" as never,
        entityType: "Account",
        entityId: "acc-1",
        dataAfter: {
          id: "acc-1",
          access_token: "secret-access",
          refresh_token: "secret-refresh",
          id_token: "secret-id",
          session_state: "secret-session",
          sessionToken: "secret-session-tok",
          token: "secret-tok",
          password: "secret-pw",
          secret: "super-secret",
          normalField: "visible",
        },
      };

      writeAuditLog(entry);

      await vi.waitFor(() => {
        expect(mockCreate).toHaveBeenCalledTimes(1);
      });

      const calledData = mockCreate.mock.calls[0][0].data;
      expect(calledData.dataAfter).toEqual({
        id: "acc-1",
        access_token: "[REDACTED]",
        refresh_token: "[REDACTED]",
        id_token: "[REDACTED]",
        session_state: "[REDACTED]",
        sessionToken: "[REDACTED]",
        token: "[REDACTED]",
        password: "[REDACTED]",
        secret: "[REDACTED]",
        normalField: "visible",
      });
    });

    it("sanitizes sensitive fields in dataBefore", async () => {
      mockGetAuditContext.mockReturnValue(undefined);

      const entry: AuditLogEntry = {
        action: "DELETE" as never,
        entityType: "Account",
        entityId: "acc-1",
        dataBefore: {
          id: "acc-1",
          access_token: "old-secret",
          normalField: "visible",
        },
      };

      writeAuditLog(entry);

      await vi.waitFor(() => {
        expect(mockCreate).toHaveBeenCalledTimes(1);
      });

      const calledData = mockCreate.mock.calls[0][0].data;
      expect(calledData.dataBefore).toEqual({
        id: "acc-1",
        access_token: "[REDACTED]",
        normalField: "visible",
      });
    });

    it("sanitizes nested objects recursively", async () => {
      mockGetAuditContext.mockReturnValue(undefined);

      const entry: AuditLogEntry = {
        action: "CREATE" as never,
        entityType: "Config",
        entityId: "cfg-1",
        dataAfter: {
          id: "cfg-1",
          nested: {
            password: "deep-secret",
            safeField: "ok",
          },
        },
      };

      writeAuditLog(entry);

      await vi.waitFor(() => {
        expect(mockCreate).toHaveBeenCalledTimes(1);
      });

      const calledData = mockCreate.mock.calls[0][0].data;
      expect(calledData.dataAfter).toEqual({
        id: "cfg-1",
        nested: {
          password: "[REDACTED]",
          safeField: "ok",
        },
      });
    });

    it("sanitizes arrays with null and primitive elements", async () => {
      mockGetAuditContext.mockReturnValue(undefined);

      const entry: AuditLogEntry = {
        action: "CREATE" as never,
        entityType: "Config",
        entityId: "cfg-1",
        dataAfter: {
          id: "cfg-1",
          items: [null, "plain-string", 42, { token: "secret", name: "ok" }],
        },
      };

      writeAuditLog(entry);

      await vi.waitFor(() => {
        expect(mockCreate).toHaveBeenCalledTimes(1);
      });

      const calledData = mockCreate.mock.calls[0][0].data;
      expect(calledData.dataAfter).toEqual({
        id: "cfg-1",
        items: [null, "plain-string", 42, { token: "[REDACTED]", name: "ok" }],
      });
    });

    it("sanitizes arrays recursively", async () => {
      mockGetAuditContext.mockReturnValue(undefined);

      const entry: AuditLogEntry = {
        action: "CREATE" as never,
        entityType: "Config",
        entityId: "cfg-1",
        dataAfter: {
          id: "cfg-1",
          items: [
            { token: "array-secret", name: "item1" },
            { token: "array-secret2", name: "item2" },
          ],
        },
      };

      writeAuditLog(entry);

      await vi.waitFor(() => {
        expect(mockCreate).toHaveBeenCalledTimes(1);
      });

      const calledData = mockCreate.mock.calls[0][0].data;
      expect(calledData.dataAfter).toEqual({
        id: "cfg-1",
        items: [
          { token: "[REDACTED]", name: "item1" },
          { token: "[REDACTED]", name: "item2" },
        ],
      });
    });

    it("passes through primitives and null in dataAfter without modification", async () => {
      mockGetAuditContext.mockReturnValue(undefined);

      const entry: AuditLogEntry = {
        action: "CREATE" as never,
        entityType: "Setting",
        entityId: "set-1",
        dataAfter: {
          id: "set-1",
          count: 42,
          enabled: true,
          label: "hello",
          nothing: null,
        },
      };

      writeAuditLog(entry);

      await vi.waitFor(() => {
        expect(mockCreate).toHaveBeenCalledTimes(1);
      });

      const calledData = mockCreate.mock.calls[0][0].data;
      expect(calledData.dataAfter).toEqual({
        id: "set-1",
        count: 42,
        enabled: true,
        label: "hello",
        nothing: null,
      });
    });

    it("handles undefined dataAfter/dataBefore (sanitize undefined)", async () => {
      mockGetAuditContext.mockReturnValue(undefined);

      writeAuditLog({
        action: "CREATE" as never,
        entityType: "Note",
        entityId: "note-1",
      });

      await vi.waitFor(() => {
        expect(mockCreate).toHaveBeenCalledTimes(1);
      });

      const calledData = mockCreate.mock.calls[0][0].data;
      expect(calledData.dataBefore).toBeUndefined();
      expect(calledData.dataAfter).toBeUndefined();
    });

    it("handles non-string patientId in data", async () => {
      mockGetAuditContext.mockReturnValue({
        userId: "user-1",
        userEmail: null,
        source: "API",
      });

      writeAuditLog({
        action: "CREATE" as never,
        entityType: "Item",
        entityId: "item-1",
        dataAfter: { id: "item-1", patientId: 12345 },
      });

      await vi.waitFor(() => {
        expect(mockCreate).toHaveBeenCalledTimes(1);
      });

      // patientId is not a string, so extractPatientId returns null
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            patientId: null,
          }),
        })
      );
    });

    it("context patientId takes precedence over extracted patientId", async () => {
      mockGetAuditContext.mockReturnValue({
        userId: "user-1",
        userEmail: null,
        source: "COMMAND",
        patientId: "context-patient",
      });

      const entry: AuditLogEntry = {
        action: "CREATE" as never,
        entityType: "Note",
        entityId: "note-1",
        dataAfter: { id: "note-1", patientId: "data-patient" },
      };

      writeAuditLog(entry);

      await vi.waitFor(() => {
        expect(mockCreate).toHaveBeenCalledTimes(1);
      });

      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            patientId: "context-patient",
          }),
        })
      );
    });
  });
});
