import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError } from "@/lib/modules/core/errors";
import { patientRepository } from "../repositories/patient.repository";
import { GetPatientInput } from "../dto/patient.dto";

export async function getPatientCommand(
  input: GetPatientInput,
  context: CommandContext
) {
  const patient = await patientRepository.findById(input.patientId);
  if (!patient) {
    throw new NotFoundError("Patient not found");
  }

  const access = context.patientAccess;
  return {
    ...patient,
    role: access?.role,
    isPrimary: access?.isPrimary,
  };
}
