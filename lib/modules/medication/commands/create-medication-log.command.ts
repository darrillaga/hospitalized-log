import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError } from "@/lib/modules/core/errors";
import { medicationRepository } from "../repositories/medication.repository";
import { CreateMedicationLogInput } from "../dto/medication.dto";

export async function createMedicationLogCommand(
  input: CreateMedicationLogInput,
  context: CommandContext
) {
  const medication = await medicationRepository.findById(input.id);
  if (!medication) {
    throw new NotFoundError("Medication not found");
  }

  const log = await medicationRepository.createLog({
    medicationId: input.id,
    administeredBy: context.user!.id,
    administeredAt: input.administeredAt ? new Date(input.administeredAt) : new Date(),
    notes: input.notes,
  });

  return log;
}
