import { z } from "zod";
import { patientTools } from "@/lib/mcp/tools/patient";
import { noteTools } from "@/lib/mcp/tools/notes";
import { roundTools } from "@/lib/mcp/tools/rounds";
import { healthTools } from "@/lib/mcp/tools/health";
import { questionTools } from "@/lib/mcp/tools/questions";
import { McpContext } from "@/lib/mcp/types";

interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: z.ZodType;
  handler: (
    input: unknown,
    context: McpContext
  ) => Promise<{ success: boolean; data?: unknown; error?: string }>;
}

const allTools: McpToolDefinition[] = [
  ...patientTools,
  ...noteTools,
  ...roundTools,
  ...healthTools,
  ...questionTools,
] as McpToolDefinition[];

/**
 * Human-readable labels for tool names (Spanish)
 */
const toolLabels: Record<string, string> = {
  get_patient_info: "Ver Info Paciente",
  update_patient_info: "Actualizar Info Paciente",
  list_notes: "Ver Notas",
  create_note: "Crear Nota",
  get_note: "Ver Nota",
  update_note: "Actualizar Nota",
  delete_note: "Eliminar Nota",
  list_rounds: "Ver Rondas",
  log_round: "Registrar Ronda",
  schedule_round: "Programar Ronda",
  update_round: "Actualizar Ronda",
  cancel_round: "Cancelar Ronda",
  list_medications: "Ver Medicamentos",
  add_medication: "Agregar Medicamento",
  log_medication_given: "Registrar Medicamento",
  record_vital_sign: "Registrar Signo Vital",
  list_vitals: "Ver Signos Vitales",
  log_visitor: "Registrar Visitante",
  mark_visitor_left: "Marcar Salida Visitante",
  list_questions: "Ver Preguntas",
  add_question: "Agregar Pregunta",
  mark_question_asked: "Marcar Pregunta",
  record_answer: "Registrar Respuesta",
};

export function getToolLabel(toolName: string): string {
  return toolLabels[toolName] ?? toolName;
}

/**
 * Get all MCP tool definitions as OpenAI function tool format
 */
export function getOpenAIToolDefinitions(): Array<{
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}> {
  return allTools.map((tool) => ({
    type: "function" as const,
    function: {
      name: tool.name,
      description: tool.description,
      parameters: z.toJSONSchema(tool.inputSchema) as Record<string, unknown>,
    },
  }));
}

/**
 * Get a tool handler by name
 */
export function getToolHandler(
  toolName: string
):
  | ((
      input: unknown,
      context: McpContext
    ) => Promise<{ success: boolean; data?: unknown; error?: string }>)
  | null {
  const tool = allTools.find((t) => t.name === toolName);
  return tool?.handler ?? null;
}

/**
 * Get the list of available tool names
 */
export function getAvailableToolNames(): string[] {
  return allTools.map((t) => t.name);
}
