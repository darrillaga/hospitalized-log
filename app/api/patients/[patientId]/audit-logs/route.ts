import { NextRequest } from "next/server";
import { handleCommandWithParams } from "@/lib/modules/core/handlers/command-handler";
import { listAuditLogsSchema } from "@/lib/modules/audit/dto/audit.dto";
import { listAuditLogsCommand } from "@/lib/modules/audit/commands/list-audit-logs.command";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ patientId: string }> }
) {
  return handleCommandWithParams(request, params, {
    schema: listAuditLogsSchema,
    requiredRole: "OWNER",
    handler: listAuditLogsCommand,
  });
}
