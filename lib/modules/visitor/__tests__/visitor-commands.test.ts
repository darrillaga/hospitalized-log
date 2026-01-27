import { describe, it, expect, vi, beforeEach } from "vitest";
import { createVisitorCommand } from "../commands/create-visitor.command";
import { listVisitorsCommand } from "../commands/list-visitors.command";
import { updateVisitorCommand } from "../commands/update-visitor.command";
import { deleteVisitorCommand } from "../commands/delete-visitor.command";
import { CommandContext } from "@/lib/modules/core/types/context";

vi.mock("../repositories/visitor.repository", () => ({
  visitorRepository: {
    create: vi.fn(),
    findMany: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

import { visitorRepository } from "../repositories/visitor.repository";

function makeContext(): CommandContext {
  return {
    user: { id: "user-1", email: "t@t.com", name: "T", image: null, role: "USER" as const },
    patientAccess: null,
  };
}

describe("createVisitorCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates visitor with all fields", async () => {
    const visitor = { id: "vis-1", name: "Jane" };
    vi.mocked(visitorRepository.create).mockResolvedValue(visitor as never);

    const result = await createVisitorCommand(
      {
        patientId: "pat-1",
        name: "Jane",
        relationship: "Daughter",
        visitedAt: "2024-06-01T14:00:00.000Z",
        notes: "Brought flowers",
      },
      makeContext()
    );

    expect(result).toEqual(visitor);
    expect(visitorRepository.create).toHaveBeenCalledWith({
      patientId: "pat-1",
      name: "Jane",
      relationship: "Daughter",
      visitedAt: new Date("2024-06-01T14:00:00.000Z"),
      notes: "Brought flowers",
      loggedBy: "user-1",
    });
  });

  it("sets loggedBy from context user", async () => {
    vi.mocked(visitorRepository.create).mockResolvedValue({ id: "vis-1" } as never);

    await createVisitorCommand(
      { patientId: "pat-1", name: "Bob" },
      makeContext()
    );

    expect(visitorRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ loggedBy: "user-1" })
    );
  });

  it("defaults visitedAt to now when omitted", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2024-06-15T16:00:00.000Z"));

    vi.mocked(visitorRepository.create).mockResolvedValue({ id: "vis-1" } as never);

    await createVisitorCommand(
      { patientId: "pat-1", name: "Alice" },
      makeContext()
    );

    expect(visitorRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ visitedAt: new Date("2024-06-15T16:00:00.000Z") })
    );

    vi.useRealTimers();
  });
});

describe("listVisitorsCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("passes patientId and limit", async () => {
    vi.mocked(visitorRepository.findMany).mockResolvedValue([]);

    await listVisitorsCommand({ patientId: "pat-1", limit: 25 }, makeContext());

    expect(visitorRepository.findMany).toHaveBeenCalledWith({
      patientId: "pat-1",
      take: 25,
    });
  });

  it("returns visitors wrapper", async () => {
    const visitors = [{ id: "vis-1" }];
    vi.mocked(visitorRepository.findMany).mockResolvedValue(visitors as never);

    const result = await listVisitorsCommand(
      { patientId: "pat-1", limit: 50 },
      makeContext()
    );

    expect(result).toEqual({ visitors });
  });
});

describe("updateVisitorCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("checks existence and updates", async () => {
    vi.mocked(visitorRepository.findById).mockResolvedValue({ id: "vis-1" } as never);
    const updated = { id: "vis-1", name: "Updated" };
    vi.mocked(visitorRepository.update).mockResolvedValue(updated as never);

    const result = await updateVisitorCommand(
      { id: "vis-1", name: "Updated" },
      makeContext()
    );

    expect(result).toEqual(updated);
  });

  it("throws NotFoundError when missing", async () => {
    vi.mocked(visitorRepository.findById).mockResolvedValue(null);

    await expect(
      updateVisitorCommand({ id: "missing" }, makeContext())
    ).rejects.toThrow("Visitor not found");
  });

  it("handles leftAt date conversion", async () => {
    vi.mocked(visitorRepository.findById).mockResolvedValue({ id: "vis-1" } as never);
    vi.mocked(visitorRepository.update).mockResolvedValue({ id: "vis-1" } as never);

    await updateVisitorCommand(
      { id: "vis-1", leftAt: "2024-06-01T16:00:00.000Z" },
      makeContext()
    );

    expect(visitorRepository.update).toHaveBeenCalledWith(
      "vis-1",
      expect.objectContaining({ leftAt: new Date("2024-06-01T16:00:00.000Z") })
    );
  });

  it("handles null leftAt", async () => {
    vi.mocked(visitorRepository.findById).mockResolvedValue({ id: "vis-1" } as never);
    vi.mocked(visitorRepository.update).mockResolvedValue({ id: "vis-1" } as never);

    await updateVisitorCommand({ id: "vis-1", leftAt: null }, makeContext());

    expect(visitorRepository.update).toHaveBeenCalledWith(
      "vis-1",
      expect.objectContaining({ leftAt: null })
    );
  });
});

describe("deleteVisitorCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("checks existence and deletes", async () => {
    vi.mocked(visitorRepository.findById).mockResolvedValue({ id: "vis-1" } as never);
    vi.mocked(visitorRepository.delete).mockResolvedValue(undefined as never);

    const result = await deleteVisitorCommand({ id: "vis-1" }, makeContext());

    expect(result).toEqual({ success: true });
  });

  it("throws NotFoundError when missing", async () => {
    vi.mocked(visitorRepository.findById).mockResolvedValue(null);

    await expect(
      deleteVisitorCommand({ id: "missing" }, makeContext())
    ).rejects.toThrow("Visitor not found");
  });
});
