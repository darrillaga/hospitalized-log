import { describe, it, expect, vi, beforeEach } from "vitest";
import { executeActionsCommand } from "../commands/execute-actions.command";
import { CommandContext } from "@/lib/modules/core/types/context";

vi.mock("../services/mcp-tools.service", () => ({
  getToolHandler: vi.fn(),
}));

import { getToolHandler } from "../services/mcp-tools.service";

function makeContext(role?: string): CommandContext {
  return {
    user: { id: "u1", email: "t@t.com", name: "T", image: null, role: "USER" as const },
    patientAccess: role
      ? ({ patientId: "p1", role, isPrimary: false, patient: { id: "p1" } } as never)
      : null,
  };
}

describe("executeActionsCommand", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws InternalError when no user context", async () => {
    const context: CommandContext = { user: null, patientAccess: null };

    await expect(
      executeActionsCommand(
        { patientId: "p1", actions: [{ tool: "create_note", input: { content: "hi" } }] },
        context
      )
    ).rejects.toThrow("User context required for action execution.");
  });

  it("throws ForbiddenError when VIEWER role", async () => {
    await expect(
      executeActionsCommand(
        { patientId: "p1", actions: [{ tool: "create_note", input: { content: "hi" } }] },
        makeContext("VIEWER")
      )
    ).rejects.toThrow("Se requiere rol de cuidador para ejecutar acciones.");
  });

  it("returns error result for unknown tool", async () => {
    vi.mocked(getToolHandler).mockReturnValue(null);

    const result = await executeActionsCommand(
      { patientId: "p1", actions: [{ tool: "unknown_tool", input: {} }] },
      makeContext()
    );

    expect(result.results).toHaveLength(1);
    expect(result.results[0].success).toBe(false);
    expect(result.results[0].error).toContain("Herramienta desconocida");
    expect(result.results[0].tool).toBe("unknown_tool");
  });

  it("executes tool successfully", async () => {
    const handler = vi.fn().mockResolvedValue({ success: true, data: { id: "note-1" } });
    vi.mocked(getToolHandler).mockReturnValue(handler);

    const result = await executeActionsCommand(
      { patientId: "p1", actions: [{ tool: "create_note", input: { content: "Hello" } }] },
      makeContext()
    );

    expect(result.results).toHaveLength(1);
    expect(result.results[0].success).toBe(true);
    expect(result.results[0].data).toEqual({ id: "note-1" });
    expect(result.results[0].tool).toBe("create_note");
    expect(handler).toHaveBeenCalledWith(
      { content: "Hello" },
      { userId: "u1", patientId: "p1" }
    );
  });

  it("catches error thrown by tool handler", async () => {
    const handler = vi.fn().mockRejectedValue(new Error("DB connection failed"));
    vi.mocked(getToolHandler).mockReturnValue(handler);

    const result = await executeActionsCommand(
      { patientId: "p1", actions: [{ tool: "create_note", input: { content: "Hello" } }] },
      makeContext()
    );

    expect(result.results).toHaveLength(1);
    expect(result.results[0].success).toBe(false);
    expect(result.results[0].error).toBe("DB connection failed");
    expect(result.results[0].tool).toBe("create_note");
  });

  it("handles non-Error thrown by tool handler", async () => {
    const handler = vi.fn().mockRejectedValue("string error");
    vi.mocked(getToolHandler).mockReturnValue(handler);

    const result = await executeActionsCommand(
      { patientId: "p1", actions: [{ tool: "create_note", input: { content: "Hi" } }] },
      makeContext()
    );

    expect(result.results[0].success).toBe(false);
    expect(result.results[0].error).toBe("Error desconocido");
  });

  it("executes multiple actions sequentially", async () => {
    const callOrder: string[] = [];

    const noteHandler = vi.fn().mockImplementation(async () => {
      callOrder.push("create_note");
      return { success: true, data: { id: "note-1" } };
    });

    const roundHandler = vi.fn().mockImplementation(async () => {
      callOrder.push("log_round");
      return { success: true, data: { id: "round-1" } };
    });

    vi.mocked(getToolHandler).mockImplementation((toolName: string) => {
      if (toolName === "create_note") return noteHandler;
      if (toolName === "log_round") return roundHandler;
      return null;
    });

    const result = await executeActionsCommand(
      {
        patientId: "p1",
        actions: [
          { tool: "create_note", input: { content: "Note" } },
          { tool: "log_round", input: { doctorName: "Dr. X" } },
        ],
      },
      makeContext()
    );

    expect(result.results).toHaveLength(2);
    expect(result.results[0].success).toBe(true);
    expect(result.results[0].tool).toBe("create_note");
    expect(result.results[1].success).toBe(true);
    expect(result.results[1].tool).toBe("log_round");
    expect(callOrder).toEqual(["create_note", "log_round"]);
  });
});
