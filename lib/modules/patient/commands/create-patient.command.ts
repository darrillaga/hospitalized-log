import { CommandContext } from "@/lib/modules/core/types/context";
import { ForbiddenError } from "@/lib/modules/core/errors";
import { patientRepository } from "../repositories/patient.repository";
import { CreatePatientInput } from "../dto/patient.dto";

export async function createPatientCommand(
  input: CreatePatientInput,
  context: CommandContext
) {
  const userId = context.user!.id;

  const limits = await patientRepository.canCreatePatient(userId);
  if (!limits.canCreate) {
    throw new ForbiddenError(
      `Patient limit reached. You can have up to ${limits.maxPatients} patient(s).`
    );
  }

  const patient = await patientRepository.createPatientWithOwner(
    {
      name: input.name,
      roomNumber: input.roomNumber,
      floor: input.floor,
      hospital: input.hospital,
      admissionDate: new Date(input.admissionDate),
    },
    userId
  );

  return { ...patient, role: "OWNER", isPrimary: true };
}
