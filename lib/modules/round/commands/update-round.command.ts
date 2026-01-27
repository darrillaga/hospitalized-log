import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError } from "@/lib/modules/core/errors";
import { roundRepository } from "../repositories/round.repository";
import { UpdateRoundInput } from "../dto/round.dto";

export async function updateRoundCommand(
  input: UpdateRoundInput,
  _context: CommandContext
) {
  const existing = await roundRepository.findById(input.id);
  if (!existing) {
    throw new NotFoundError("Round not found");
  }

  const { id, scheduledAt, completedAt, ...rest } = input;
  const round = await roundRepository.update(id, {
    ...rest,
    ...(scheduledAt !== undefined && {
      scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
    }),
    ...(completedAt !== undefined && {
      completedAt: completedAt ? new Date(completedAt) : null,
    }),
  });

  return round;
}
