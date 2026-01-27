import { CommandContext } from "@/lib/modules/core/types/context";
import { UnauthorizedError, ValidationError } from "@/lib/modules/core/errors";
import { isAdmin } from "@/lib/admin";
import { adminRepository } from "../repositories/admin.repository";
import { CreateWhitelistInput } from "../dto/admin.dto";

export async function createWhitelistCommand(
  input: CreateWhitelistInput,
  context: CommandContext
) {
  if (!context.user || !isAdmin(context.user.email)) {
    throw new UnauthorizedError();
  }

  const email = input.email.toLowerCase();

  const existing = await adminRepository.findWhitelistByEmail(email);
  if (existing) {
    throw new ValidationError("Este email ya está en la lista");
  }

  const entry = await adminRepository.createWhitelistEntry({
    email,
    approvedBy: context.user.email,
  });

  return entry;
}
