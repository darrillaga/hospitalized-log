import { CommandContext } from "@/lib/modules/core/types/context";
import { visitorRepository } from "../repositories/visitor.repository";
import { ListVisitorsInput } from "../dto/visitor.dto";

export async function listVisitorsCommand(
  input: ListVisitorsInput,
  _context: CommandContext
) {
  const visitors = await visitorRepository.findMany({
    patientId: input.patientId,
    take: input.limit,
  });

  return { visitors };
}
