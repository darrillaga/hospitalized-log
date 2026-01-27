import { CommandContext } from "@/lib/modules/core/types/context";
import { UnauthorizedError, NotFoundError } from "@/lib/modules/core/errors";
import { isAdmin } from "@/lib/admin";
import { adminRepository } from "../repositories/admin.repository";
import { UpdateFeatureFlagsInput } from "../dto/admin.dto";

export async function updateFeatureFlagsCommand(
  input: UpdateFeatureFlagsInput,
  context: CommandContext
) {
  if (!context.user || !isAdmin(context.user.email)) {
    throw new UnauthorizedError();
  }

  const user = await adminRepository.findUserById(input.userId);
  if (!user) {
    throw new NotFoundError("User not found");
  }

  const { userId, premiumUntil, ...rest } = input;
  const flags = await adminRepository.upsertFeatureFlags(userId, {
    ...rest,
    ...(premiumUntil !== undefined && {
      premiumUntil: premiumUntil ? new Date(premiumUntil) : null,
    }),
  });

  return flags;
}
