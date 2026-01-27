import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError } from "@/lib/modules/core/errors";
import { noteRepository } from "../repositories/note.repository";
import { GetNoteInput } from "../dto/note.dto";

export async function getNoteCommand(
  input: GetNoteInput,
  _context: CommandContext
) {
  const note = await noteRepository.findById(input.id);
  if (!note) {
    throw new NotFoundError("Note not found");
  }

  return note;
}
