import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError } from "@/lib/modules/core/errors";
import { medicationRepository } from "../repositories/medication.repository";
import { UpdateMedicationInput } from "../dto/medication.dto";

export async function updateMedicationCommand(
  input: UpdateMedicationInput,
  _context: CommandContext
) {
  const existing = await medicationRepository.findById(input.id);
  if (!existing) {
    throw new NotFoundError("Medication not found");
  }

  const { id, startDate, endDate, ...rest } = input;
  const medication = await medicationRepository.update(id, {
    ...rest,
    ...(startDate !== undefined && { startDate: new Date(startDate) }),
    ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
  });

  return medication;
}
