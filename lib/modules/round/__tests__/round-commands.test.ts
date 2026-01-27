import { describe, it, expect, vi, beforeEach } from "vitest";
import { createRoundCommand } from "../commands/create-round.command";
import { listRoundsCommand } from "../commands/list-rounds.command";
import { getRoundCommand } from "../commands/get-round.command";
import { updateRoundCommand } from "../commands/update-round.command";
import { deleteRoundCommand } from "../commands/delete-round.command";
import { CommandContext } from "@/lib/modules/core/types/context";

vi.mock("../repositories/round.repository", () => ({
  roundRepository: {
    create: vi.fn(),
    findMany: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

import { roundRepository } from "../repositories/round.repository";

function makeContext(): CommandContext {
  return {
    user: { id: "user-1", email: "t@t.com", name: "T", image: null, role: "USER" as const },
    patientAccess: null,
  };
}

describe("createRoundCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates round with all fields", async () => {
    const round = { id: "r-1", doctorName: "Dr. Smith" };
    vi.mocked(roundRepository.create).mockResolvedValue(round as never);

    const result = await createRoundCommand(
      {
        patientId: "pat-1",
        doctorName: "Dr. Smith",
        specialty: "Cardiology",
        notes: "Checkup",
        scheduledAt: "2024-06-01T10:00:00.000Z",
        completedAt: "2024-06-01T11:00:00.000Z",
      },
      makeContext()
    );

    expect(result).toEqual(round);
    expect(roundRepository.create).toHaveBeenCalledWith({
      patientId: "pat-1",
      doctorName: "Dr. Smith",
      specialty: "Cardiology",
      notes: "Checkup",
      scheduledAt: new Date("2024-06-01T10:00:00.000Z"),
      completedAt: new Date("2024-06-01T11:00:00.000Z"),
      createdById: "user-1",
    });
  });

  it("passes null for optional dates when omitted", async () => {
    vi.mocked(roundRepository.create).mockResolvedValue({ id: "r-1" } as never);

    await createRoundCommand(
      { patientId: "pat-1", doctorName: "Dr. X", notes: "N" },
      makeContext()
    );

    expect(roundRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        scheduledAt: null,
        completedAt: null,
      })
    );
  });

  it("sets createdById from context", async () => {
    vi.mocked(roundRepository.create).mockResolvedValue({ id: "r-1" } as never);

    await createRoundCommand(
      { patientId: "pat-1", doctorName: "Dr. X", notes: "N" },
      makeContext()
    );

    expect(roundRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ createdById: "user-1" })
    );
  });
});

describe("listRoundsCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("passes type filter", async () => {
    vi.mocked(roundRepository.findMany).mockResolvedValue([]);

    await listRoundsCommand({ patientId: "pat-1", type: "past" }, makeContext());

    expect(roundRepository.findMany).toHaveBeenCalledWith({
      patientId: "pat-1",
      type: "past",
    });
  });

  it("returns rounds wrapper", async () => {
    const rounds = [{ id: "r-1" }];
    vi.mocked(roundRepository.findMany).mockResolvedValue(rounds as never);

    const result = await listRoundsCommand({ patientId: "pat-1" }, makeContext());

    expect(result).toEqual({ rounds });
  });
});

describe("getRoundCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns round when found", async () => {
    const round = { id: "r-1", doctorName: "Dr. X" };
    vi.mocked(roundRepository.findById).mockResolvedValue(round as never);

    const result = await getRoundCommand({ id: "r-1" }, makeContext());

    expect(result).toEqual(round);
  });

  it("throws NotFoundError when missing", async () => {
    vi.mocked(roundRepository.findById).mockResolvedValue(null);

    await expect(getRoundCommand({ id: "missing" }, makeContext())).rejects.toThrow(
      "Round not found"
    );
  });
});

describe("updateRoundCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("checks existence and updates", async () => {
    vi.mocked(roundRepository.findById).mockResolvedValue({ id: "r-1" } as never);
    const updated = { id: "r-1", notes: "Updated" };
    vi.mocked(roundRepository.update).mockResolvedValue(updated as never);

    const result = await updateRoundCommand({ id: "r-1", notes: "Updated" }, makeContext());

    expect(result).toEqual(updated);
  });

  it("throws NotFoundError when missing", async () => {
    vi.mocked(roundRepository.findById).mockResolvedValue(null);

    await expect(updateRoundCommand({ id: "missing" }, makeContext())).rejects.toThrow(
      "Round not found"
    );
  });

  it("handles null date values", async () => {
    vi.mocked(roundRepository.findById).mockResolvedValue({ id: "r-1" } as never);
    vi.mocked(roundRepository.update).mockResolvedValue({ id: "r-1" } as never);

    await updateRoundCommand({ id: "r-1", scheduledAt: null, completedAt: null }, makeContext());

    expect(roundRepository.update).toHaveBeenCalledWith(
      "r-1",
      expect.objectContaining({ scheduledAt: null, completedAt: null })
    );
  });

  it("converts date strings to Date objects", async () => {
    vi.mocked(roundRepository.findById).mockResolvedValue({ id: "r-1" } as never);
    vi.mocked(roundRepository.update).mockResolvedValue({ id: "r-1" } as never);

    await updateRoundCommand({ id: "r-1", scheduledAt: "2024-07-01T10:00:00.000Z" }, makeContext());

    expect(roundRepository.update).toHaveBeenCalledWith(
      "r-1",
      expect.objectContaining({ scheduledAt: new Date("2024-07-01T10:00:00.000Z") })
    );
  });

  it("converts completedAt string to Date when provided", async () => {
    vi.mocked(roundRepository.findById).mockResolvedValue({ id: "r-1" } as never);
    vi.mocked(roundRepository.update).mockResolvedValue({ id: "r-1" } as never);

    await updateRoundCommand(
      { id: "r-1", completedAt: "2024-07-01T11:00:00.000Z" },
      makeContext()
    );

    expect(roundRepository.update).toHaveBeenCalledWith(
      "r-1",
      expect.objectContaining({ completedAt: new Date("2024-07-01T11:00:00.000Z") })
    );
  });
});

describe("deleteRoundCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("checks existence and deletes", async () => {
    vi.mocked(roundRepository.findById).mockResolvedValue({ id: "r-1" } as never);
    vi.mocked(roundRepository.delete).mockResolvedValue(undefined as never);

    const result = await deleteRoundCommand({ id: "r-1" }, makeContext());

    expect(result).toEqual({ success: true });
  });

  it("throws NotFoundError when missing", async () => {
    vi.mocked(roundRepository.findById).mockResolvedValue(null);

    await expect(deleteRoundCommand({ id: "missing" }, makeContext())).rejects.toThrow(
      "Round not found"
    );
  });
});
