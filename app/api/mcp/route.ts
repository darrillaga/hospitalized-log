import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, unauthorized, badRequest } from "@/lib/api-utils";
import { z } from "zod";
import { runWithAuditContext } from "@/lib/modules/audit/services/audit-context.service";

// Import tool handlers
import { getPatientInfo, updatePatientInfo } from "@/lib/mcp/tools/patient";
import { listNotes, createNote, getNote, updateNote, deleteNote } from "@/lib/mcp/tools/notes";
import {
  listRounds,
  logRound,
  scheduleRound,
  updateRound,
  cancelRound,
} from "@/lib/mcp/tools/rounds";
import {
  listMedications,
  addMedication,
  logMedicationGiven,
  recordVitalSign,
  listVitals,
  logVisitor,
  markVisitorLeft,
} from "@/lib/mcp/tools/health";
import {
  listQuestions,
  addQuestion,
  markQuestionAsked,
  recordAnswer,
} from "@/lib/mcp/tools/questions";
import { McpContext } from "@/lib/mcp/types";

// Tool registry mapping tool names to handlers
type ToolHandler = (
  input: unknown,
  context: McpContext
) => Promise<{ success: boolean; data?: unknown; error?: string }>;

const toolHandlers: Record<string, ToolHandler> = {
  // Patient
  get_patient_info: getPatientInfo as ToolHandler,
  update_patient_info: updatePatientInfo as ToolHandler,
  // Notes
  list_notes: listNotes as ToolHandler,
  create_note: createNote as ToolHandler,
  get_note: getNote as ToolHandler,
  update_note: updateNote as ToolHandler,
  delete_note: deleteNote as ToolHandler,
  // Rounds
  list_rounds: listRounds as ToolHandler,
  log_round: logRound as ToolHandler,
  schedule_round: scheduleRound as ToolHandler,
  update_round: updateRound as ToolHandler,
  cancel_round: cancelRound as ToolHandler,
  // Health
  list_medications: listMedications as ToolHandler,
  add_medication: addMedication as ToolHandler,
  log_medication_given: logMedicationGiven as ToolHandler,
  record_vital_sign: recordVitalSign as ToolHandler,
  list_vitals: listVitals as ToolHandler,
  log_visitor: logVisitor as ToolHandler,
  mark_visitor_left: markVisitorLeft as ToolHandler,
  // Questions
  list_questions: listQuestions as ToolHandler,
  add_question: addQuestion as ToolHandler,
  mark_question_asked: markQuestionAsked as ToolHandler,
  record_answer: recordAnswer as ToolHandler,
};

// Request schema
const toolCallSchema = z.object({
  tool: z.string().min(1),
  input: z.record(z.string(), z.unknown()),
});

// GET /api/mcp - List available tools
export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return unauthorized();

  const tools = Object.keys(toolHandlers).map((name) => ({
    name,
    description: getToolDescription(name),
  }));

  return NextResponse.json({ tools });
}

// POST /api/mcp - Execute a tool
export async function POST(request: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) return unauthorized();

  try {
    const body = await request.json();
    const { tool, input } = toolCallSchema.parse(body);

    const handler = toolHandlers[tool];
    if (!handler) {
      return badRequest(`Unknown tool: ${tool}`);
    }

    // Create context from authenticated user
    const context: McpContext = {
      userId: user.id,
      patientId: typeof input.patientId === "string" ? input.patientId : undefined,
    };

    // Rate limiting check - in production, implement proper rate limiting with Redis

    // Audit logging
    await logToolCall(user.id, tool, input);

    // Execute the tool (wrapped in audit context)
    const result = await runWithAuditContext(
      {
        userId: user.id,
        userEmail: user.email ?? null,
        source: "MCP",
        patientId: context.patientId,
        ipAddress:
          request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip") ?? undefined,
        userAgent: request.headers.get("user-agent") ?? undefined,
        requestPath: request.nextUrl.pathname,
      },
      () => handler(input, context)
    );

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return badRequest(error.issues[0]?.message ?? "Validation error");
    }
    console.error("MCP tool error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Internal error",
      },
      { status: 500 }
    );
  }
}

// Helper to get tool descriptions
function getToolDescription(name: string): string {
  const descriptions: Record<string, string> = {
    get_patient_info: "Get patient information including name, room, and emergency contacts",
    update_patient_info: "Update patient information",
    list_notes: "List notes for a patient",
    create_note: "Create a new note",
    get_note: "Get a specific note",
    update_note: "Update an existing note",
    delete_note: "Delete a note",
    list_rounds: "List medical rounds",
    log_round: "Log a completed medical round",
    schedule_round: "Schedule a future medical round",
    update_round: "Update a medical round",
    cancel_round: "Cancel a scheduled round",
    list_medications: "List medications for a patient",
    add_medication: "Add a new medication",
    log_medication_given: "Log medication administration",
    record_vital_sign: "Record a vital sign measurement",
    list_vitals: "List vital sign measurements",
    log_visitor: "Log a visitor arrival",
    mark_visitor_left: "Mark a visitor as left",
    list_questions: "List questions for doctors",
    add_question: "Add a new question",
    mark_question_asked: "Mark a question as asked",
    record_answer: "Record a doctor's answer",
  };
  return descriptions[name] ?? "No description available";
}

// Audit logging (stores in database or logging service)
async function logToolCall(userId: string, tool: string, input: Record<string, unknown>) {
  // Remove sensitive data from logs
  const sanitizedInput = { ...input };
  delete sanitizedInput.password;
  delete sanitizedInput.token;

  // In production, store to database or logging service
  console.log(
    JSON.stringify({
      type: "mcp_tool_call",
      userId,
      tool,
      input: sanitizedInput,
      timestamp: new Date().toISOString(),
    })
  );
}
