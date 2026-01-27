import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError } from "@/lib/modules/core/errors";
import { medicationRepository } from "../repositories/medication.repository";
import { DeleteMedicationInput } from "../dto/medication.dto";

export async function deleteMedicationCommand(
  input: DeleteMedicationInput,
  _context: CommandContext
) {
  const existing = await medicationRepository.findById(input.id);
  if (!existing) {
    throw new NotFoundError("Medication not found");
  }

  await medicationRepository.delete(input.id);
  return { success: true };
}
