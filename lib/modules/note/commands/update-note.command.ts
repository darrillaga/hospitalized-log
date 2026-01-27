import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError } from "@/lib/modules/core/errors";
import { noteRepository } from "../repositories/note.repository";
import { UpdateNoteInput, NoteOutput } from "../dto/note.dto";

export async function updateNoteCommand(
  input: UpdateNoteInput,
  _context: CommandContext
): Promise<NoteOutput> {
  const existingNote = await noteRepository.findById(input.id);
  if (!existingNote) {
    throw new NotFoundError("Note not found");
  }

  const { id, ...updateData } = input;
  const note = await noteRepository.update(id, updateData);

  return note;
}
