import { CommandContext } from "@/lib/modules/core/types/context";
import { roundRepository } from "../repositories/round.repository";
import { ListRoundsInput } from "../dto/round.dto";

export async function listRoundsCommand(
  input: ListRoundsInput,
  _context: CommandContext
) {
  const rounds = await roundRepository.findMany({
    patientId: input.patientId,
    type: input.type,
  });

  return { rounds };
}
