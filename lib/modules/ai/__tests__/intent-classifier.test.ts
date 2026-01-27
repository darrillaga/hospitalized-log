import { describe, it, expect, vi, beforeEach } from "vitest";
import { classifyIntent } from "../services/intent-classifier.service";

vi.mock("@/lib/ai/openai", () => ({
  generateChatCompletion: vi.fn(),
}));

import { generateChatCompletion } from "@/lib/ai/openai";

describe("classifyIntent", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns 'action' when AI says action", async () => {
    vi.mocked(generateChatCompletion).mockResolvedValue("action");
    expect(await classifyIntent("Create a note")).toBe("action");
  });

  it("returns 'question' when AI says question", async () => {
    vi.mocked(generateChatCompletion).mockResolvedValue("question");
    expect(await classifyIntent("What is the patient status?")).toBe("question");
  });

  it("returns 'question' for null response", async () => {
    vi.mocked(generateChatCompletion).mockResolvedValue(null);
    expect(await classifyIntent("test")).toBe("question");
  });

  it("returns 'question' for unrecognized response", async () => {
    vi.mocked(generateChatCompletion).mockResolvedValue("something else");
    expect(await classifyIntent("test")).toBe("question");
  });

  it("handles Action with different casing", async () => {
    vi.mocked(generateChatCompletion).mockResolvedValue("  Action  ");
    expect(await classifyIntent("test")).toBe("action");
  });
});
