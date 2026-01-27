import { CommandContext } from "@/lib/modules/core/types/context";
import { UnauthorizedError } from "@/lib/modules/core/errors";
import { isAdmin } from "@/lib/admin";
import { adminRepository } from "../repositories/admin.repository";
import { ListFeatureFlagsInput } from "../dto/admin.dto";

export async function listFeatureFlagsCommand(
  _input: ListFeatureFlagsInput,
  context: CommandContext
) {
  if (!context.user || !isAdmin(context.user.email)) {
    throw new UnauthorizedError();
  }

  const users = await adminRepository.findAllUsersWithFlags();
  return { users };
}
