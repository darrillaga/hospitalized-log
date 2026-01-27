import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError } from "@/lib/modules/core/errors";
import { noteRepository } from "../repositories/note.repository";
import { DeleteNoteInput, DeleteNoteOutput } from "../dto/note.dto";

export async function deleteNoteCommand(
  input: DeleteNoteInput,
  _context: CommandContext
): Promise<DeleteNoteOutput> {
  const existingNote = await noteRepository.findById(input.id);
  if (!existingNote) {
    throw new NotFoundError("Note not found");
  }

  await noteRepository.delete(input.id);

  return { success: true };
}
