import { CommandContext } from "@/lib/modules/core/types/context";
import { patientRepository } from "../repositories/patient.repository";
import { ListPatientsInput } from "../dto/patient.dto";

export async function listPatientsCommand(
  _input: ListPatientsInput,
  context: CommandContext
) {
  const userId = context.user!.id;

  const patients = await patientRepository.findUserPatients(userId);
  const limits = await patientRepository.canCreatePatient(userId);

  return {
    patients,
    canCreate: limits.canCreate,
    currentCount: limits.currentCount,
    maxPatients: limits.maxPatients,
  };
}
