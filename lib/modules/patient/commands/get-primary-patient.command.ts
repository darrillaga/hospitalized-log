import { CommandContext } from "@/lib/modules/core/types/context";
import { patientRepository } from "../repositories/patient.repository";
import { GetPrimaryPatientInput } from "../dto/patient.dto";

export async function getPrimaryPatientCommand(
  _input: GetPrimaryPatientInput,
  context: CommandContext
) {
  const userId = context.user!.id;
  const primaryPatientId = await patientRepository.findPrimaryPatientId(userId);

  if (!primaryPatientId) {
    return { patient: null };
  }

  const patient = await patientRepository.findById(primaryPatientId);
  return { patient };
}
