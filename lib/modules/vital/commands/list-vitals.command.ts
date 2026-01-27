import { CommandContext } from "@/lib/modules/core/types/context";
import { vitalRepository } from "../repositories/vital.repository";
import { ListVitalsInput } from "../dto/vital.dto";

export async function listVitalsCommand(
  input: ListVitalsInput,
  _context: CommandContext
) {
  const vitals = await vitalRepository.findMany({
    patientId: input.patientId,
    type: input.type,
    take: input.limit,
  });

  return { vitals };
}
