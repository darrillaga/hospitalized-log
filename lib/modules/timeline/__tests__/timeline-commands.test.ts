import { describe, it, expect, vi, beforeEach } from "vitest";
import { getTimelineCommand } from "../commands/get-timeline.command";
import { CommandContext } from "@/lib/modules/core/types/context";

vi.mock("@/lib/db", () => ({
  prisma: {
    note: { findMany: vi.fn() },
    medicalRound: { findMany: vi.fn() },
    medicationLog: { findMany: vi.fn() },
    vitalSign: { findMany: vi.fn() },
    visitor: { findMany: vi.fn() },
    question: { findMany: vi.fn() },
  },
}));

vi.mock("../services/event-transformer.service", () => ({
  transformNotes: vi.fn((notes) =>
    notes.map((n: { id: string }) => ({
      id: n.id,
      type: "note",
      title: "Nota",
      description: "content",
      timestamp: "2024-06-15T10:00:00.000Z",
    }))
  ),
  transformRounds: vi.fn(() => []),
  transformMedicationLogs: vi.fn(() => []),
  transformVitals: vi.fn(() => []),
  transformVisitors: vi.fn(() => []),
  transformQuestions: vi.fn(() => []),
}));

import { prisma } from "@/lib/db";
import {
  transformNotes,
  transformRounds,
  transformMedicationLogs,
  transformVitals,
  transformVisitors,
  transformQuestions,
} from "../services/event-transformer.service";

function makeContext(): CommandContext {
  return {
    user: { id: "user-1", email: "t@t.com", name: "T", image: null, role: "USER" as const },
    patientAccess: null,
  };
}

describe("getTimelineCommand", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset transformer mocks to default (process input to output)
    vi.mocked(transformNotes).mockImplementation((notes) =>
      notes.map((n: { id: string }) => ({
        id: n.id,
        type: "note" as const,
        title: "Nota",
        description: "content",
        timestamp: "2024-06-15T10:00:00.000Z",
      }))
    );
    vi.mocked(transformRounds).mockReturnValue([]);
    vi.mocked(transformMedicationLogs).mockReturnValue([]);
    vi.mocked(transformVitals).mockReturnValue([]);
    vi.mocked(transformVisitors).mockReturnValue([]);
    vi.mocked(transformQuestions).mockReturnValue([]);
    // Default prisma mocks to return empty
    vi.mocked(prisma.note.findMany).mockResolvedValue([]);
    vi.mocked(prisma.medicalRound.findMany).mockResolvedValue([]);
    vi.mocked(prisma.medicationLog.findMany).mockResolvedValue([]);
    vi.mocked(prisma.vitalSign.findMany).mockResolvedValue([]);
    vi.mocked(prisma.visitor.findMany).mockResolvedValue([]);
    vi.mocked(prisma.question.findMany).mockResolvedValue([]);
  });

  it("fetches all event types when no type filter", async () => {
    const result = await getTimelineCommand(
      { patientId: "pat-1", page: 1, limit: 50 },
      makeContext()
    );

    expect(prisma.note.findMany).toHaveBeenCalled();
    expect(prisma.medicalRound.findMany).toHaveBeenCalled();
    expect(prisma.medicationLog.findMany).toHaveBeenCalled();
    expect(prisma.vitalSign.findMany).toHaveBeenCalled();
    expect(prisma.visitor.findMany).toHaveBeenCalled();
    expect(prisma.question.findMany).toHaveBeenCalled();
    expect(result.events).toEqual([]);
  });

  it("filters by type when provided", async () => {
    vi.mocked(prisma.note.findMany).mockResolvedValue([{ id: "n-1" }] as never);

    const result = await getTimelineCommand(
      { patientId: "pat-1", type: "note", page: 1, limit: 50 },
      makeContext()
    );

    expect(prisma.note.findMany).toHaveBeenCalled();
    expect(prisma.medicalRound.findMany).not.toHaveBeenCalled();
    expect(transformNotes).toHaveBeenCalled();
    expect(result.events).toHaveLength(1);
  });

  it("skips notes when filtering by a different type", async () => {
    vi.mocked(transformRounds).mockReturnValue([
      {
        id: "r-1",
        type: "round",
        title: "Round",
        description: "Dr. Smith",
        timestamp: "2024-06-15T10:00:00.000Z",
      },
    ] as never);
    vi.mocked(prisma.medicalRound.findMany).mockResolvedValue([{ id: "r-1" }] as never);

    const result = await getTimelineCommand(
      { patientId: "pat-1", type: "round", page: 1, limit: 50 },
      makeContext()
    );

    expect(prisma.note.findMany).not.toHaveBeenCalled();
    expect(prisma.medicalRound.findMany).toHaveBeenCalled();
    expect(prisma.medicationLog.findMany).not.toHaveBeenCalled();
    expect(result.events).toHaveLength(1);
  });

  it("paginates results correctly", async () => {
    // Mock transformers to return multiple events with different timestamps
    vi.mocked(transformNotes).mockReturnValue([
      {
        id: "1",
        type: "note",
        title: "N",
        description: "D",
        timestamp: "2024-06-15T10:00:00.000Z",
      },
      {
        id: "2",
        type: "note",
        title: "N",
        description: "D",
        timestamp: "2024-06-15T09:00:00.000Z",
      },
      {
        id: "3",
        type: "note",
        title: "N",
        description: "D",
        timestamp: "2024-06-15T08:00:00.000Z",
      },
    ] as never);
    vi.mocked(prisma.note.findMany).mockResolvedValue([{}, {}, {}] as never);

    const result = await getTimelineCommand(
      { patientId: "pat-1", page: 2, limit: 1 },
      makeContext()
    );

    expect(result.events).toHaveLength(1);
    expect(result.pagination).toEqual({
      page: 2,
      limit: 1,
      total: 3,
      totalPages: 3,
    });
  });

  it("sorts events by timestamp descending", async () => {
    vi.mocked(transformNotes).mockReturnValue([
      {
        id: "old",
        type: "note",
        title: "N",
        description: "D",
        timestamp: "2024-06-15T08:00:00.000Z",
      },
      {
        id: "new",
        type: "note",
        title: "N",
        description: "D",
        timestamp: "2024-06-15T12:00:00.000Z",
      },
    ] as never);
    vi.mocked(prisma.note.findMany).mockResolvedValue([{}, {}] as never);

    const result = await getTimelineCommand(
      { patientId: "pat-1", page: 1, limit: 50 },
      makeContext()
    );

    expect(result.events[0].id).toBe("new");
    expect(result.events[1].id).toBe("old");
  });

  it("returns empty events with correct pagination", async () => {
    const result = await getTimelineCommand(
      { patientId: "pat-1", page: 1, limit: 50 },
      makeContext()
    );

    expect(result.events).toEqual([]);
    expect(result.pagination).toEqual({
      page: 1,
      limit: 50,
      total: 0,
      totalPages: 0,
    });
  });
});
