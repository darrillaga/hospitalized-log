import { CommandContext } from "@/lib/modules/core/types/context";
import { InternalError } from "@/lib/modules/core/errors";
import { evaluateMcpActions, ProposedAction } from "@/lib/ai/openai";
import { gatherPatientContext } from "../services/patient-context.service";
import { getOpenAIToolDefinitions } from "../services/mcp-tools.service";
import { EvaluateActionsInput } from "../dto/ai.dto";

export async function evaluateActionsCommand(
  input: EvaluateActionsInput,
  _context: CommandContext
): Promise<{ actions: ProposedAction[] }> {
  const contextEntries = await gatherPatientContext(input.patientId);

  const patientContext = contextEntries
    .map(
      (c) =>
        `[${c.timestamp.toLocaleDateString("es")}] ${c.type}: ${c.content}`
    )
    .join("\n");

  const tools = getOpenAIToolDefinitions();

  let actions = await evaluateMcpActions(
    input.message,
    patientContext,
    tools
  );

  if (!actions) {
    throw new InternalError("No se pudieron evaluar las acciones. Intenta de nuevo.");
  }

  // Inject patientId into any action input that needs it
  actions = actions.map((action) => ({
    ...action,
    input: {
      ...action.input,
      patientId: action.input.patientId ?? input.patientId,
    },
  }));

  // If reprocessing, filter out already-executed tools
  if (input.excludeTools && input.excludeTools.length > 0) {
    actions = actions.filter(
      (a) => !input.excludeTools!.includes(`${a.tool}:${JSON.stringify(a.input)}`)
    );
  }

  return { actions };
}
