import { CommandContext } from "@/lib/modules/core/types/context";
import { medicationRepository } from "../repositories/medication.repository";
import { CreateMedicationInput } from "../dto/medication.dto";

export async function createMedicationCommand(
  input: CreateMedicationInput,
  _context: CommandContext
) {
  const medication = await medicationRepository.create({
    patientId: input.patientId,
    name: input.name,
    dosage: input.dosage,
    frequency: input.frequency,
    startDate: new Date(input.startDate),
    endDate: input.endDate ? new Date(input.endDate) : null,
    ...(input.imageUrl && { imageUrl: input.imageUrl }),
  });

  return medication;
}
