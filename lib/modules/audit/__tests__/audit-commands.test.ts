import { describe, it, expect, vi, beforeEach } from "vitest";
import { listAuditLogsCommand } from "../commands/list-audit-logs.command";
import { CommandContext } from "@/lib/modules/core/types/context";

vi.mock("../repositories/audit.repository", () => ({
  auditRepository: {
    findMany: vi.fn(),
  },
}));

import { auditRepository } from "../repositories/audit.repository";

function makeContext(): CommandContext {
  return {
    user: { id: "user-1", email: "t@t.com", name: "T", image: null, role: "USER" as const },
    patientAccess: null,
  };
}

describe("listAuditLogsCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists audit logs with basic filters", async () => {
    const mockResult = {
      logs: [{ id: "log-1" }],
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
    };
    vi.mocked(auditRepository.findMany).mockResolvedValue(mockResult as never);

    const result = await listAuditLogsCommand(
      { patientId: "pat-1", page: 1, limit: 20 },
      makeContext()
    );

    expect(result.logs).toEqual([{ id: "log-1" }]);
    expect(result.pagination).toEqual({ page: 1, limit: 20, total: 1, totalPages: 1 });
  });

  it("passes all filters including dates", async () => {
    const mockResult = { logs: [], total: 0, page: 1, limit: 20, totalPages: 0 };
    vi.mocked(auditRepository.findMany).mockResolvedValue(mockResult as never);

    await listAuditLogsCommand(
      {
        patientId: "pat-1",
        entityType: "Note",
        action: "CREATE" as any,
        source: "COMMAND" as any,
        startDate: "2024-01-01T00:00:00.000Z",
        endDate: "2024-12-31T23:59:59.999Z",
        page: 2,
        limit: 10,
      },
      makeContext()
    );

    expect(auditRepository.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        patientId: "pat-1",
        entityType: "Note",
        action: "CREATE",
        source: "COMMAND",
        page: 2,
        limit: 10,
      })
    );
  });
});
