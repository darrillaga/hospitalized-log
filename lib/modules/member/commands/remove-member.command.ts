import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError, ForbiddenError } from "@/lib/modules/core/errors";
import { getServerTranslations } from "@/lib/i18n";
import { memberRepository } from "../repositories/member.repository";
import { RemoveMemberInput, RemoveMemberOutput } from "../dto/member.dto";

const t = getServerTranslations("Members");

export async function removeMemberCommand(
  input: RemoveMemberInput,
  _context: CommandContext
): Promise<RemoveMemberOutput> {
  const member = await memberRepository.findById(input.memberId, input.patientId);
  if (!member) {
    throw new NotFoundError(t("errorMemberNotFound"));
  }

  // Prevent removing the last OWNER
  if (member.role === "OWNER") {
    const ownerCount = await memberRepository.countOwners(input.patientId);
    if (ownerCount <= 1) {
      throw new ForbiddenError(t("errorLastAdminRemove"));
    }
  }

  await memberRepository.delete(input.memberId);

  return { success: true };
}
