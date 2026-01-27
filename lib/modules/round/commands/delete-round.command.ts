import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError } from "@/lib/modules/core/errors";
import { roundRepository } from "../repositories/round.repository";
import { DeleteRoundInput } from "../dto/round.dto";

export async function deleteRoundCommand(
  input: DeleteRoundInput,
  _context: CommandContext
) {
  const existing = await roundRepository.findById(input.id);
  if (!existing) {
    throw new NotFoundError("Round not found");
  }

  await roundRepository.delete(input.id);
  return { success: true };
}
