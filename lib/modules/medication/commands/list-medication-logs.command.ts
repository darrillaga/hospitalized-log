import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError } from "@/lib/modules/core/errors";
import { medicationRepository } from "../repositories/medication.repository";
import { ListMedicationLogsInput } from "../dto/medication.dto";

export async function listMedicationLogsCommand(
  input: ListMedicationLogsInput,
  _context: CommandContext
) {
  const medication = await medicationRepository.findById(input.id);
  if (!medication) {
    throw new NotFoundError("Medication not found");
  }

  const logs = await medicationRepository.findLogs(input.id);
  return { logs };
}
