import { CommandContext } from "@/lib/modules/core/types/context";
import { auditRepository } from "../repositories/audit.repository";
import { ListAuditLogsInput, ListAuditLogsOutput } from "../dto/audit.dto";

export async function listAuditLogsCommand(
  input: ListAuditLogsInput,
  _context: CommandContext
): Promise<ListAuditLogsOutput> {
  const result = await auditRepository.findMany({
    patientId: input.patientId,
    entityType: input.entityType,
    action: input.action,
    source: input.source,
    startDate: input.startDate ? new Date(input.startDate) : undefined,
    endDate: input.endDate ? new Date(input.endDate) : undefined,
    page: input.page,
    limit: input.limit,
  });

  return {
    logs: result.logs,
    pagination: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    },
  };
}
