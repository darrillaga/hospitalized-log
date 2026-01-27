import { CommandContext } from "@/lib/modules/core/types/context";
import { ForbiddenError, InternalError } from "@/lib/modules/core/errors";
import { getToolHandler } from "../services/mcp-tools.service";
import { ExecuteActionsInput } from "../dto/ai.dto";

interface ActionResult {
  tool: string;
  success: boolean;
  data?: unknown;
  error?: string;
}

export async function executeActionsCommand(
  input: ExecuteActionsInput,
  context: CommandContext
): Promise<{ results: ActionResult[] }> {
  if (!context.user) {
    throw new InternalError("User context required for action execution.");
  }

  // Require CAREGIVER role for executing actions
  if (context.patientAccess && context.patientAccess.role === "VIEWER") {
    throw new ForbiddenError("Se requiere rol de cuidador para ejecutar acciones.");
  }

  const results: ActionResult[] = [];

  // Execute sequentially to avoid race conditions
  for (const action of input.actions) {
    const handler = getToolHandler(action.tool);
    if (!handler) {
      results.push({
        tool: action.tool,
        success: false,
        error: `Herramienta desconocida: ${action.tool}`,
      });
      continue;
    }

    try {
      const mcpContext = {
        userId: context.user.id,
        patientId: input.patientId,
      };

      const result = await handler(action.input, mcpContext);
      results.push({
        tool: action.tool,
        success: result.success,
        data: result.data,
        error: result.error,
      });
    } catch (error) {
      results.push({
        tool: action.tool,
        success: false,
        error: error instanceof Error ? error.message : "Error desconocido",
      });
    }
  }

  return { results };
}
