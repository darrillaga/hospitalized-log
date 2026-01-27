import { CommandContext } from "@/lib/modules/core/types/context";
import { medicationRepository } from "../repositories/medication.repository";
import { ListMedicationsInput } from "../dto/medication.dto";

export async function listMedicationsCommand(
  input: ListMedicationsInput,
  _context: CommandContext
) {
  const medications = await medicationRepository.findMany({
    patientId: input.patientId,
    activeOnly: input.active === "true",
  });

  return { medications };
}
