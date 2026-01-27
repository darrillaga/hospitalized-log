import { CommandContext } from "@/lib/modules/core/types/context";
import { vitalRepository } from "../repositories/vital.repository";
import { CreateVitalInput } from "../dto/vital.dto";

export async function createVitalCommand(
  input: CreateVitalInput,
  context: CommandContext
) {
  const vital = await vitalRepository.create({
    patientId: input.patientId,
    type: input.type,
    value: input.value,
    unit: input.unit,
    notes: input.notes,
    recordedBy: context.user!.id,
    recordedAt: input.recordedAt ? new Date(input.recordedAt) : new Date(),
  });

  return vital;
}
