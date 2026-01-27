import { CommandContext } from "@/lib/modules/core/types/context";
import { patientRepository } from "../repositories/patient.repository";
import { CreateContactInput } from "../dto/patient.dto";

export async function createContactCommand(
  input: CreateContactInput,
  _context: CommandContext
) {
  const contact = await patientRepository.createContact({
    patientId: input.patientId,
    name: input.name,
    phone: input.phone,
    relationship: input.relationship,
  });

  return contact;
}
