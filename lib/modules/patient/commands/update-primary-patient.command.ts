import { CommandContext } from "@/lib/modules/core/types/context";
import { ValidationError, ForbiddenError } from "@/lib/modules/core/errors";
import { patientRepository } from "../repositories/patient.repository";
import { validatePatientAccess } from "@/lib/api-utils";
import { UpdatePrimaryPatientInput } from "../dto/patient.dto";

export async function updatePrimaryPatientCommand(
  input: UpdatePrimaryPatientInput,
  context: CommandContext
) {
  const userId = context.user!.id;
  const primaryPatientId = await patientRepository.findPrimaryPatientId(userId);

  if (!primaryPatientId) {
    throw new ValidationError("No patient found");
  }

  const access = await validatePatientAccess(userId, primaryPatientId, "CAREGIVER");
  if (!access) {
    throw new ForbiddenError("You don't have permission to update this patient");
  }

  const { admissionDate, ...rest } = input;
  const patient = await patientRepository.update(primaryPatientId, {
    ...rest,
    ...(admissionDate !== undefined && { admissionDate: new Date(admissionDate) }),
  });

  return patient;
}
