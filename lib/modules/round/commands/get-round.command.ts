import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError } from "@/lib/modules/core/errors";
import { roundRepository } from "../repositories/round.repository";
import { GetRoundInput } from "../dto/round.dto";

export async function getRoundCommand(
  input: GetRoundInput,
  _context: CommandContext
) {
  const round = await roundRepository.findById(input.id);
  if (!round) {
    throw new NotFoundError("Round not found");
  }

  return round;
}
