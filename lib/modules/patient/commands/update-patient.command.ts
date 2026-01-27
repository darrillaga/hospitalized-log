import { CommandContext } from "@/lib/modules/core/types/context";
import { patientRepository } from "../repositories/patient.repository";
import { UpdatePatientInput } from "../dto/patient.dto";

export async function updatePatientCommand(
  input: UpdatePatientInput,
  context: CommandContext
) {
  const userId = context.user!.id;
  const { patientId, isPrimary, admissionDate, ...rest } = input;

  // Handle primary patient update
  if (isPrimary) {
    await patientRepository.setPrimaryPatient(userId, patientId);
  }

  // Update patient info
  const patient = await patientRepository.update(patientId, {
    ...rest,
    ...(admissionDate !== undefined && { admissionDate: new Date(admissionDate) }),
  });

  // Get updated access info
  const updatedAccess = await patientRepository.getUserPatientAccess(userId, patientId);

  return {
    ...patient,
    role: updatedAccess?.role ?? context.patientAccess?.role,
    isPrimary: updatedAccess?.isPrimary ?? context.patientAccess?.isPrimary,
  };
}
