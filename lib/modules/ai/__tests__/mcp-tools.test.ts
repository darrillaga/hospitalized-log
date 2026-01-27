import { describe, it, expect, vi, beforeEach } from "vitest";
import { z } from "zod";

vi.mock("@/lib/mcp/tools/patient", () => ({
  patientTools: [
    {
      name: "get_patient_info",
      description: "Get patient info",
      inputSchema: z.object({ patientId: z.string() }),
      handler: vi.fn().mockResolvedValue({ success: true, data: {} }),
    },
  ],
}));

vi.mock("@/lib/mcp/tools/notes", () => ({
  noteTools: [
    {
      name: "create_note",
      description: "Create a note",
      inputSchema: z.object({ patientId: z.string(), content: z.string() }),
      handler: vi.fn().mockResolvedValue({ success: true, data: {} }),
    },
  ],
}));

vi.mock("@/lib/mcp/tools/rounds", () => ({
  roundTools: [
    {
      name: "log_round",
      description: "Log a medical round",
      inputSchema: z.object({ patientId: z.string() }),
      handler: vi.fn().mockResolvedValue({ success: true, data: {} }),
    },
  ],
}));

vi.mock("@/lib/mcp/tools/health", () => ({
  healthTools: [
    {
      name: "record_vital_sign",
      description: "Record a vital sign",
      inputSchema: z.object({ patientId: z.string(), type: z.string() }),
      handler: vi.fn().mockResolvedValue({ success: true, data: {} }),
    },
  ],
}));

vi.mock("@/lib/mcp/tools/questions", () => ({
  questionTools: [
    {
      name: "add_question",
      description: "Add a question",
      inputSchema: z.object({ patientId: z.string(), content: z.string() }),
      handler: vi.fn().mockResolvedValue({ success: true, data: {} }),
    },
  ],
}));

import {
  getToolLabel,
  getOpenAIToolDefinitions,
  getToolHandler,
  getAvailableToolNames,
} from "../services/mcp-tools.service";

describe("mcp-tools.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getToolLabel", () => {
    it("returns a known label for a known tool name", () => {
      expect(getToolLabel("get_patient_info")).toBe("Ver Info Paciente");
    });

    it("returns the toolName itself for an unknown tool", () => {
      expect(getToolLabel("unknown_tool")).toBe("unknown_tool");
    });
  });

  describe("getOpenAIToolDefinitions", () => {
    it("returns an array with type 'function' for each tool", () => {
      const defs = getOpenAIToolDefinitions();

      expect(Array.isArray(defs)).toBe(true);
      expect(defs.length).toBeGreaterThan(0);

      for (const def of defs) {
        expect(def.type).toBe("function");
        expect(def.function).toBeDefined();
        expect(def.function.name).toBeDefined();
        expect(def.function.description).toBeDefined();
        expect(def.function.parameters).toBeDefined();
      }
    });
  });

  describe("getToolHandler", () => {
    it("returns a handler for an existing tool", () => {
      const handler = getToolHandler("get_patient_info");

      expect(handler).not.toBeNull();
      expect(typeof handler).toBe("function");
    });

    it("returns null for a nonexistent tool", () => {
      const handler = getToolHandler("nonexistent_tool");

      expect(handler).toBeNull();
    });
  });

  describe("getAvailableToolNames", () => {
    it("returns an array of strings", () => {
      const names = getAvailableToolNames();

      expect(Array.isArray(names)).toBe(true);
      expect(names.length).toBeGreaterThan(0);

      for (const name of names) {
        expect(typeof name).toBe("string");
      }
    });

    it("contains the mocked tool names", () => {
      const names = getAvailableToolNames();

      expect(names).toContain("get_patient_info");
      expect(names).toContain("create_note");
      expect(names).toContain("log_round");
      expect(names).toContain("record_vital_sign");
      expect(names).toContain("add_question");
    });
  });
});
