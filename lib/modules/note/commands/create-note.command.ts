import { CommandContext } from "@/lib/modules/core/types/context";
import { noteRepository } from "../repositories/note.repository";
import { CreateNoteInput, NoteOutput } from "../dto/note.dto";

export async function createNoteCommand(
  input: CreateNoteInput,
  context: CommandContext
): Promise<NoteOutput> {
  const note = await noteRepository.create({
    patientId: input.patientId,
    authorId: context.user!.id,
    content: input.content,
    type: input.type,
    audioUrl: input.audioUrl,
  });

  return note;
}
