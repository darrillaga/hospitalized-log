import { CommandContext } from "@/lib/modules/core/types/context";
import { UnauthorizedError, NotFoundError, ValidationError } from "@/lib/modules/core/errors";
import { isAdmin } from "@/lib/admin";
import { adminRepository } from "../repositories/admin.repository";
import { DeleteWhitelistInput } from "../dto/admin.dto";

export async function deleteWhitelistCommand(
  input: DeleteWhitelistInput,
  context: CommandContext
) {
  if (!context.user || !isAdmin(context.user.email)) {
    throw new UnauthorizedError();
  }

  const entry = await adminRepository.findWhitelistById(input.id);
  if (!entry) {
    throw new NotFoundError("Entrada no encontrada");
  }

  if (entry.email === context.user.email.toLowerCase()) {
    throw new ValidationError("No puedes eliminarte a ti mismo de la lista");
  }

  await adminRepository.deleteWhitelistEntry(input.id);
  return { success: true };
}
