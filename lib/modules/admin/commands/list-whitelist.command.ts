import { CommandContext } from "@/lib/modules/core/types/context";
import { UnauthorizedError } from "@/lib/modules/core/errors";
import { isAdmin } from "@/lib/admin";
import { adminRepository } from "../repositories/admin.repository";
import { ListWhitelistInput } from "../dto/admin.dto";

export async function listWhitelistCommand(
  _input: ListWhitelistInput,
  context: CommandContext
) {
  if (!context.user || !isAdmin(context.user.email)) {
    throw new UnauthorizedError();
  }

  const entries = await adminRepository.findAllWhitelistEntries();
  return { entries };
}
