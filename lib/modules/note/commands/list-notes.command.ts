import { CommandContext } from "@/lib/modules/core/types/context";
import { noteRepository } from "../repositories/note.repository";
import { ListNotesInput, ListNotesOutput } from "../dto/note.dto";

export async function listNotesCommand(
  input: ListNotesInput,
  _context: CommandContext
): Promise<ListNotesOutput> {
  const { patientId, page, limit } = input;
  const skip = (page - 1) * limit;

  const [notes, total] = await Promise.all([
    noteRepository.findMany({ patientId, skip, take: limit }),
    noteRepository.count({ patientId }),
  ]);

  return {
    notes,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}
