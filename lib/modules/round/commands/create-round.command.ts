import { CommandContext } from "@/lib/modules/core/types/context";
import { roundRepository } from "../repositories/round.repository";
import { CreateRoundInput } from "../dto/round.dto";

export async function createRoundCommand(
  input: CreateRoundInput,
  context: CommandContext
) {
  const round = await roundRepository.create({
    patientId: input.patientId,
    doctorName: input.doctorName,
    specialty: input.specialty,
    notes: input.notes,
    scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
    completedAt: input.completedAt ? new Date(input.completedAt) : null,
    createdById: context.user!.id,
  });

  return round;
}
