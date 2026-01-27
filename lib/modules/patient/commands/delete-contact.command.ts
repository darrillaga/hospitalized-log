import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError } from "@/lib/modules/core/errors";
import { patientRepository } from "../repositories/patient.repository";
import { DeleteContactInput } from "../dto/patient.dto";

export async function deleteContactCommand(
  input: DeleteContactInput,
  _context: CommandContext
) {
  const existing = await patientRepository.findContactById(input.id);
  if (!existing) {
    throw new NotFoundError("Contact not found");
  }

  await patientRepository.deleteContact(input.id);
  return { success: true };
}
