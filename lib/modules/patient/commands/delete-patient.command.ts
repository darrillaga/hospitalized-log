import { CommandContext } from "@/lib/modules/core/types/context";
import { patientRepository } from "../repositories/patient.repository";
import { DeletePatientInput } from "../dto/patient.dto";

export async function deletePatientCommand(
  input: DeletePatientInput,
  context: CommandContext
) {
  const userId = context.user!.id;

  await patientRepository.delete(input.patientId);
  await patientRepository.reassignPrimaryAfterDelete(userId);

  return { success: true };
}
