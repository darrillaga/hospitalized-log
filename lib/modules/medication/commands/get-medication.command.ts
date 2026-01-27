import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError } from "@/lib/modules/core/errors";
import { medicationRepository } from "../repositories/medication.repository";
import { GetMedicationInput } from "../dto/medication.dto";

export async function getMedicationCommand(
  input: GetMedicationInput,
  _context: CommandContext
) {
  const medication = await medicationRepository.findById(input.id);
  if (!medication) {
    throw new NotFoundError("Medication not found");
  }

  return medication;
}
