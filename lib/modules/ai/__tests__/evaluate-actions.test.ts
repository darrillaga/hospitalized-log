import { describe, it, expect, vi, beforeEach } from "vitest";
import { evaluateActionsCommand } from "../commands/evaluate-actions.command";
import { CommandContext } from "@/lib/modules/core/types/context";

vi.mock("../services/patient-context.service", () => ({
  gatherPatientContext: vi.fn(),
}));
vi.mock("@/lib/ai/openai", () => ({
  evaluateMcpActions: vi.fn(),
}));
vi.mock("../services/mcp-tools.service", () => ({
  getOpenAIToolDefinitions: vi.fn(),
}));

import { gatherPatientContext } from "../services/patient-context.service";
import { evaluateMcpActions } from "@/lib/ai/openai";
import { getOpenAIToolDefinitions } from "../services/mcp-tools.service";

function makeContext(): CommandContext {
  return {
    user: { id: "u1", email: "t@t.com", name: "T", image: null, role: "USER" as const },
    patientAccess: null,
  };
}

describe("evaluateActionsCommand", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns actions with patientId injected", async () => {
    const contextEntries = [{ type: "Nota", content: "Patient stable", timestamp: new Date() }];
    vi.mocked(gatherPatientContext).mockResolvedValue(contextEntries);

    const toolDefs = [
      {
        type: "function" as const,
        function: { name: "create_note", description: "Create", parameters: {} },
      },
    ];
    vi.mocked(getOpenAIToolDefinitions).mockReturnValue(toolDefs);

    const proposedActions = [
      {
        tool: "create_note",
        input: { content: "New note" },
        description: "Create note",
        reasoning: "User asked",
      },
    ];
    vi.mocked(evaluateMcpActions).mockResolvedValue(proposedActions);

    const result = await evaluateActionsCommand(
      { patientId: "p1", message: "Create a note saying hello" },
      makeContext()
    );

    expect(result.actions).toHaveLength(1);
    expect(result.actions[0].input.patientId).toBe("p1");
    expect(result.actions[0].tool).toBe("create_note");
    expect(gatherPatientContext).toHaveBeenCalledWith("p1");
    expect(getOpenAIToolDefinitions).toHaveBeenCalled();
    expect(evaluateMcpActions).toHaveBeenCalled();
  });

  it("keeps existing patientId if already set in action input", async () => {
    vi.mocked(gatherPatientContext).mockResolvedValue([]);
    vi.mocked(getOpenAIToolDefinitions).mockReturnValue([]);

    const proposedActions = [
      {
        tool: "create_note",
        input: { content: "Note", patientId: "existing-patient" },
        description: "Create note",
        reasoning: "User asked",
      },
    ];
    vi.mocked(evaluateMcpActions).mockResolvedValue(proposedActions);

    const result = await evaluateActionsCommand(
      { patientId: "p1", message: "Create note" },
      makeContext()
    );

    expect(result.actions[0].input.patientId).toBe("existing-patient");
  });

  it("throws InternalError when AI returns null", async () => {
    vi.mocked(gatherPatientContext).mockResolvedValue([]);
    vi.mocked(getOpenAIToolDefinitions).mockReturnValue([]);
    vi.mocked(evaluateMcpActions).mockResolvedValue(null as never);

    await expect(
      evaluateActionsCommand({ patientId: "p1", message: "Do something" }, makeContext())
    ).rejects.toThrow("No se pudieron evaluar las acciones");
  });

  it("filters out actions matching excludeTools", async () => {
    vi.mocked(gatherPatientContext).mockResolvedValue([]);
    vi.mocked(getOpenAIToolDefinitions).mockReturnValue([]);

    const actions = [
      {
        tool: "create_note",
        input: { content: "Note" },
        description: "Create",
        reasoning: "Asked",
      },
      { tool: "log_round", input: { doctorName: "Dr. X" }, description: "Log", reasoning: "Asked" },
    ];
    vi.mocked(evaluateMcpActions).mockResolvedValue(actions);

    // Build the exclude key exactly as the source code does:
    // `${a.tool}:${JSON.stringify(a.input)}`
    // Note: patientId gets injected first, so the final input has patientId
    const excludeKey = `create_note:${JSON.stringify({ content: "Note", patientId: "p1" })}`;

    const result = await evaluateActionsCommand(
      { patientId: "p1", message: "Do stuff", excludeTools: [excludeKey] },
      makeContext()
    );

    expect(result.actions).toHaveLength(1);
    expect(result.actions[0].tool).toBe("log_round");
  });

  it("does not filter actions when excludeTools is empty", async () => {
    vi.mocked(gatherPatientContext).mockResolvedValue([]);
    vi.mocked(getOpenAIToolDefinitions).mockReturnValue([]);

    const actions = [
      {
        tool: "create_note",
        input: { content: "Note" },
        description: "Create",
        reasoning: "Asked",
      },
    ];
    vi.mocked(evaluateMcpActions).mockResolvedValue(actions);

    const result = await evaluateActionsCommand(
      { patientId: "p1", message: "Create note", excludeTools: [] },
      makeContext()
    );

    expect(result.actions).toHaveLength(1);
  });
});
