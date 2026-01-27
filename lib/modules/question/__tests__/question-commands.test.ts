import { describe, it, expect, vi, beforeEach } from "vitest";
import { createQuestionCommand } from "../commands/create-question.command";
import { listQuestionsCommand } from "../commands/list-questions.command";
import { getQuestionCommand } from "../commands/get-question.command";
import { updateQuestionCommand } from "../commands/update-question.command";
import { deleteQuestionCommand } from "../commands/delete-question.command";
import { CommandContext } from "@/lib/modules/core/types/context";

vi.mock("../repositories/question.repository", () => ({
  questionRepository: {
    create: vi.fn(),
    findMany: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

import { questionRepository } from "../repositories/question.repository";

function makeContext(): CommandContext {
  return {
    user: { id: "user-1", email: "t@t.com", name: "T", image: null, role: "USER" as const },
    patientAccess: null,
  };
}

describe("createQuestionCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates question with all fields", async () => {
    const question = { id: "q-1", content: "When to eat?" };
    vi.mocked(questionRepository.create).mockResolvedValue(question as never);

    const result = await createQuestionCommand(
      { patientId: "pat-1", content: "When to eat?", category: "Diet", priority: "HIGH" },
      makeContext()
    );

    expect(result).toEqual(question);
    expect(questionRepository.create).toHaveBeenCalledWith({
      patientId: "pat-1",
      content: "When to eat?",
      category: "Diet",
      priority: "HIGH",
      createdById: "user-1",
    });
  });

  it("sets createdById from context", async () => {
    vi.mocked(questionRepository.create).mockResolvedValue({ id: "q-1" } as never);

    await createQuestionCommand(
      { patientId: "pat-1", content: "Test?", priority: "MEDIUM" },
      makeContext()
    );

    expect(questionRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ createdById: "user-1" })
    );
  });
});

describe("listQuestionsCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("passes status filter", async () => {
    vi.mocked(questionRepository.findMany).mockResolvedValue([]);

    await listQuestionsCommand({ patientId: "pat-1", status: "PENDING" }, makeContext());

    expect(questionRepository.findMany).toHaveBeenCalledWith({
      patientId: "pat-1",
      status: "PENDING",
    });
  });

  it("returns questions wrapper", async () => {
    const questions = [{ id: "q-1" }];
    vi.mocked(questionRepository.findMany).mockResolvedValue(questions as never);

    const result = await listQuestionsCommand({ patientId: "pat-1" }, makeContext());

    expect(result).toEqual({ questions });
  });
});

describe("getQuestionCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns question when found", async () => {
    const question = { id: "q-1", content: "What?" };
    vi.mocked(questionRepository.findById).mockResolvedValue(question as never);

    const result = await getQuestionCommand({ id: "q-1" }, makeContext());

    expect(result).toEqual(question);
  });

  it("throws NotFoundError when missing", async () => {
    vi.mocked(questionRepository.findById).mockResolvedValue(null);

    await expect(getQuestionCommand({ id: "missing" }, makeContext())).rejects.toThrow(
      "Question not found"
    );
  });
});

describe("updateQuestionCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("checks existence and updates", async () => {
    vi.mocked(questionRepository.findById).mockResolvedValue({ id: "q-1" } as never);
    const updated = { id: "q-1", content: "Updated?" };
    vi.mocked(questionRepository.update).mockResolvedValue(updated as never);

    const result = await updateQuestionCommand({ id: "q-1", content: "Updated?" }, makeContext());

    expect(result).toEqual(updated);
  });

  it("throws NotFoundError when missing", async () => {
    vi.mocked(questionRepository.findById).mockResolvedValue(null);

    await expect(updateQuestionCommand({ id: "missing" }, makeContext())).rejects.toThrow(
      "Question not found"
    );
  });

  it("sets answeredById and answeredAt when answering", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2024-06-15T10:00:00.000Z"));

    vi.mocked(questionRepository.findById).mockResolvedValue({ id: "q-1" } as never);
    vi.mocked(questionRepository.update).mockResolvedValue({ id: "q-1" } as never);

    await updateQuestionCommand(
      { id: "q-1", status: "ANSWERED", answer: "Take it daily" },
      makeContext()
    );

    expect(questionRepository.update).toHaveBeenCalledWith(
      "q-1",
      expect.objectContaining({
        status: "ANSWERED",
        answer: "Take it daily",
        answeredById: "user-1",
        answeredAt: new Date("2024-06-15T10:00:00.000Z"),
      })
    );

    vi.useRealTimers();
  });

  it("updates category and priority when provided", async () => {
    vi.mocked(questionRepository.findById).mockResolvedValue({ id: "q-1" } as never);
    vi.mocked(questionRepository.update).mockResolvedValue({ id: "q-1" } as never);

    await updateQuestionCommand(
      { id: "q-1", category: "Diet", priority: "HIGH" },
      makeContext()
    );

    expect(questionRepository.update).toHaveBeenCalledWith(
      "q-1",
      expect.objectContaining({ category: "Diet", priority: "HIGH" })
    );
  });

  it("does not set answeredById when status is not ANSWERED", async () => {
    vi.mocked(questionRepository.findById).mockResolvedValue({ id: "q-1" } as never);
    vi.mocked(questionRepository.update).mockResolvedValue({ id: "q-1" } as never);

    await updateQuestionCommand({ id: "q-1", status: "ASKED" }, makeContext());

    const updateCall = vi.mocked(questionRepository.update).mock.calls[0][1] as Record<
      string,
      unknown
    >;
    expect(updateCall).not.toHaveProperty("answeredById");
    expect(updateCall).not.toHaveProperty("answeredAt");
  });
});

describe("deleteQuestionCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("checks existence and deletes", async () => {
    vi.mocked(questionRepository.findById).mockResolvedValue({ id: "q-1" } as never);
    vi.mocked(questionRepository.delete).mockResolvedValue(undefined as never);

    const result = await deleteQuestionCommand({ id: "q-1" }, makeContext());

    expect(result).toEqual({ success: true });
  });

  it("throws NotFoundError when missing", async () => {
    vi.mocked(questionRepository.findById).mockResolvedValue(null);

    await expect(deleteQuestionCommand({ id: "missing" }, makeContext())).rejects.toThrow(
      "Question not found"
    );
  });
});
