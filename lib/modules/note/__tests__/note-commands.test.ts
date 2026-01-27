import { describe, it, expect, vi, beforeEach } from "vitest";
import { createNoteCommand } from "../commands/create-note.command";
import { listNotesCommand } from "../commands/list-notes.command";
import { getNoteCommand } from "../commands/get-note.command";
import { updateNoteCommand } from "../commands/update-note.command";
import { deleteNoteCommand } from "../commands/delete-note.command";
import { CommandContext } from "@/lib/modules/core/types/context";

vi.mock("../repositories/note.repository", () => ({
  noteRepository: {
    create: vi.fn(),
    findMany: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    count: vi.fn(),
  },
}));

import { noteRepository } from "../repositories/note.repository";

function makeContext(): CommandContext {
  return {
    user: { id: "user-1", email: "t@t.com", name: "T", image: null, role: "USER" as const },
    patientAccess: null,
  };
}

describe("createNoteCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates note with authorId from context", async () => {
    const note = { id: "n-1", content: "Patient resting" };
    vi.mocked(noteRepository.create).mockResolvedValue(note as never);

    const result = await createNoteCommand(
      { patientId: "pat-1", content: "Patient resting", type: "TEXT" as never },
      makeContext()
    );

    expect(result).toEqual(note);
    expect(noteRepository.create).toHaveBeenCalledWith({
      patientId: "pat-1",
      authorId: "user-1",
      content: "Patient resting",
      type: "TEXT",
      audioUrl: undefined,
    });
  });

  it("passes audioUrl when provided", async () => {
    vi.mocked(noteRepository.create).mockResolvedValue({ id: "n-1" } as never);

    await createNoteCommand(
      {
        patientId: "pat-1",
        content: "Voice note",
        type: "VOICE" as never,
        audioUrl: "https://storage.example.com/audio.mp3",
      },
      makeContext()
    );

    expect(noteRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ audioUrl: "https://storage.example.com/audio.mp3" })
    );
  });
});

describe("listNotesCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("calculates pagination correctly", async () => {
    const notes = [{ id: "n-1" }, { id: "n-2" }];
    vi.mocked(noteRepository.findMany).mockResolvedValue(notes as never);
    vi.mocked(noteRepository.count).mockResolvedValue(45);

    const result = await listNotesCommand(
      { patientId: "pat-1", page: 3, limit: 10 },
      makeContext()
    );

    expect(noteRepository.findMany).toHaveBeenCalledWith({
      patientId: "pat-1",
      skip: 20,
      take: 10,
    });
    expect(result.pagination).toEqual({
      page: 3,
      limit: 10,
      total: 45,
      totalPages: 5,
    });
  });

  it("calculates totalPages correctly", async () => {
    vi.mocked(noteRepository.findMany).mockResolvedValue([]);
    vi.mocked(noteRepository.count).mockResolvedValue(21);

    const result = await listNotesCommand(
      { patientId: "pat-1", page: 1, limit: 20 },
      makeContext()
    );

    expect(result.pagination.totalPages).toBe(2);
  });

  it("returns notes in result", async () => {
    const notes = [{ id: "n-1" }];
    vi.mocked(noteRepository.findMany).mockResolvedValue(notes as never);
    vi.mocked(noteRepository.count).mockResolvedValue(1);

    const result = await listNotesCommand(
      { patientId: "pat-1", page: 1, limit: 20 },
      makeContext()
    );

    expect(result.notes).toEqual(notes);
  });
});

describe("getNoteCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns note when found", async () => {
    const note = { id: "n-1", content: "Test" };
    vi.mocked(noteRepository.findById).mockResolvedValue(note as never);

    const result = await getNoteCommand({ id: "n-1" }, makeContext());

    expect(result).toEqual(note);
  });

  it("throws NotFoundError when missing", async () => {
    vi.mocked(noteRepository.findById).mockResolvedValue(null);

    await expect(
      getNoteCommand({ id: "missing" }, makeContext())
    ).rejects.toThrow("Note not found");
  });
});

describe("updateNoteCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("checks existence and updates", async () => {
    vi.mocked(noteRepository.findById).mockResolvedValue({ id: "n-1" } as never);
    const updated = { id: "n-1", content: "Updated" };
    vi.mocked(noteRepository.update).mockResolvedValue(updated as never);

    const result = await updateNoteCommand(
      { id: "n-1", content: "Updated" },
      makeContext()
    );

    expect(result).toEqual(updated);
  });

  it("throws NotFoundError when missing", async () => {
    vi.mocked(noteRepository.findById).mockResolvedValue(null);

    await expect(
      updateNoteCommand({ id: "missing" }, makeContext())
    ).rejects.toThrow("Note not found");
  });

  it("excludes id from update data", async () => {
    vi.mocked(noteRepository.findById).mockResolvedValue({ id: "n-1" } as never);
    vi.mocked(noteRepository.update).mockResolvedValue({ id: "n-1" } as never);

    await updateNoteCommand({ id: "n-1", content: "New" }, makeContext());

    const updateData = vi.mocked(noteRepository.update).mock.calls[0][1] as Record<string, unknown>;
    expect(updateData).not.toHaveProperty("id");
    expect(updateData).toHaveProperty("content", "New");
  });
});

describe("deleteNoteCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("checks existence and deletes", async () => {
    vi.mocked(noteRepository.findById).mockResolvedValue({ id: "n-1" } as never);
    vi.mocked(noteRepository.delete).mockResolvedValue(undefined as never);

    const result = await deleteNoteCommand({ id: "n-1" }, makeContext());

    expect(result).toEqual({ success: true });
  });

  it("throws NotFoundError when missing", async () => {
    vi.mocked(noteRepository.findById).mockResolvedValue(null);

    await expect(
      deleteNoteCommand({ id: "missing" }, makeContext())
    ).rejects.toThrow("Note not found");
  });
});
