import { describe, it, expect, vi, beforeEach } from "vitest";
import { answerQuestionCommand } from "../commands/answer-question.command";
import { generateRecapCommand } from "../commands/generate-recap.command";
import { extractQuestionsCommand } from "../commands/extract-questions.command";
import { CommandContext } from "@/lib/modules/core/types/context";

vi.mock("../services/patient-context.service", () => ({
  gatherPatientContext: vi.fn(),
  gatherDayEvents: vi.fn(),
}));

vi.mock("@/lib/ai/openai", () => ({
  answerPatientQuestion: vi.fn(),
  generateDailyRecap: vi.fn(),
  extractQuestionsFromNotes: vi.fn(),
}));

vi.mock("../services/common-questions.service", () => ({
  tryCommonQuestion: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    note: { findMany: vi.fn() },
    question: { create: vi.fn() },
  },
}));

import { gatherPatientContext, gatherDayEvents } from "../services/patient-context.service";
import {
  answerPatientQuestion,
  generateDailyRecap,
  extractQuestionsFromNotes,
} from "@/lib/ai/openai";
import { tryCommonQuestion } from "../services/common-questions.service";
import { prisma } from "@/lib/db";

function makeContext(): CommandContext {
  return {
    user: { id: "user-1", email: "t@t.com", name: "T", image: null, role: "USER" as const },
    patientAccess: null,
  };
}

describe("answerQuestionCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns common answer when tryCommonQuestion matches", async () => {
    const commonAnswer = { answer: "3 days", citations: [], confidence: "high" as const };
    vi.mocked(tryCommonQuestion).mockResolvedValue(commonAnswer);

    const result = await answerQuestionCommand(
      { patientId: "pat-1", question: "cuantos dias hospitalizado" },
      makeContext()
    );

    expect(result).toEqual(commonAnswer);
    expect(gatherPatientContext).not.toHaveBeenCalled();
    expect(answerPatientQuestion).not.toHaveBeenCalled();
  });

  it("gathers context and calls AI when no common answer", async () => {
    vi.mocked(tryCommonQuestion).mockResolvedValue(null);
    const context = [{ type: "Nota", content: "Patient resting", timestamp: new Date() }];
    vi.mocked(gatherPatientContext).mockResolvedValue(context);
    const aiResult = { answer: "The patient is doing well", confidence: 0.9 };
    vi.mocked(answerPatientQuestion).mockResolvedValue(aiResult as never);

    const result = await answerQuestionCommand(
      { patientId: "pat-1", question: "How is the patient?" },
      makeContext()
    );

    expect(result).toEqual(aiResult);
    expect(gatherPatientContext).toHaveBeenCalledWith("pat-1");
    expect(answerPatientQuestion).toHaveBeenCalledWith("How is the patient?", context);
  });

  it("throws InternalError when AI returns null", async () => {
    vi.mocked(tryCommonQuestion).mockResolvedValue(null);
    vi.mocked(gatherPatientContext).mockResolvedValue([]);
    vi.mocked(answerPatientQuestion).mockResolvedValue(null);

    await expect(
      answerQuestionCommand({ patientId: "pat-1", question: "Test?" }, makeContext())
    ).rejects.toThrow("No se pudo procesar la pregunta");
  });
});

describe("generateRecapCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("generates recap for default date (today)", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2024-06-15T10:00:00.000Z"));

    const events = [{ type: "Nota", title: "Text", description: "Content", timestamp: new Date() }];
    vi.mocked(gatherDayEvents).mockResolvedValue(events as never);
    vi.mocked(generateDailyRecap).mockResolvedValue("Summary of today" as never);

    const result = await generateRecapCommand({ patientId: "pat-1" }, makeContext());

    expect(result.recap).toBe("Summary of today");
    expect(result.eventCount).toBe(1);
    expect(gatherDayEvents).toHaveBeenCalledWith("pat-1", expect.any(Date));

    vi.useRealTimers();
  });

  it("uses provided date", async () => {
    const events = [{ type: "Nota", title: "T", description: "D", timestamp: new Date() }];
    vi.mocked(gatherDayEvents).mockResolvedValue(events as never);
    vi.mocked(generateDailyRecap).mockResolvedValue("Summary" as never);

    const result = await generateRecapCommand(
      { patientId: "pat-1", date: "2024-06-10" },
      makeContext()
    );

    expect(result.date).toContain("2024-06-10");
  });

  it("returns null recap for empty events", async () => {
    vi.mocked(gatherDayEvents).mockResolvedValue([]);

    const result = await generateRecapCommand({ patientId: "pat-1" }, makeContext());

    expect(result.recap).toBeNull();
    expect(result.message).toBe("No hay eventos para esta fecha");
    expect(generateDailyRecap).not.toHaveBeenCalled();
  });

  it("throws InternalError when AI fails", async () => {
    vi.mocked(gatherDayEvents).mockResolvedValue([
      { type: "Nota", title: "T", description: "D", timestamp: new Date() },
    ] as never);
    vi.mocked(generateDailyRecap).mockResolvedValue(null);

    await expect(generateRecapCommand({ patientId: "pat-1" }, makeContext())).rejects.toThrow(
      "No se pudo generar el resumen"
    );
  });
});

describe("extractQuestionsCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns empty when no notes exist", async () => {
    vi.mocked(prisma.note.findMany).mockResolvedValue([]);

    const result = await extractQuestionsCommand({ patientId: "pat-1" }, makeContext());

    expect(result.questions).toEqual([]);
    expect(result.message).toBe("No hay notas para analizar");
  });

  it("returns empty when AI finds no questions", async () => {
    vi.mocked(prisma.note.findMany).mockResolvedValue([
      { content: "Normal day", createdAt: new Date() },
    ] as never);
    vi.mocked(extractQuestionsFromNotes).mockResolvedValue([]);

    const result = await extractQuestionsCommand({ patientId: "pat-1" }, makeContext());

    expect(result.questions).toEqual([]);
    expect(result.message).toBe("No se encontraron preguntas relevantes");
  });

  it("creates questions with extractedByAI flag", async () => {
    vi.mocked(prisma.note.findMany).mockResolvedValue([
      { content: "Should we change medication?", createdAt: new Date() },
    ] as never);
    vi.mocked(extractQuestionsFromNotes).mockResolvedValue(["Should we change the medication?"]);
    const createdQuestion = { id: "q-1", content: "Should we change the medication?" };
    vi.mocked(prisma.question.create).mockResolvedValue(createdQuestion as never);

    const result = await extractQuestionsCommand({ patientId: "pat-1" }, makeContext());

    expect(result.questions).toEqual([createdQuestion]);
    expect(result.message).toContain("1 pregunta");
    expect(prisma.question.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        patientId: "pat-1",
        content: "Should we change the medication?",
        priority: "MEDIUM",
        status: "PENDING",
        createdById: "user-1",
        extractedByAI: true,
      }),
    });
  });
});
