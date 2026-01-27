import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError } from "@/lib/modules/core/errors";
import { visitorRepository } from "../repositories/visitor.repository";
import { DeleteVisitorInput } from "../dto/visitor.dto";

export async function deleteVisitorCommand(
  input: DeleteVisitorInput,
  _context: CommandContext
) {
  const existing = await visitorRepository.findById(input.id);
  if (!existing) {
    throw new NotFoundError("Visitor not found");
  }

  await visitorRepository.delete(input.id);
  return { success: true };
}
