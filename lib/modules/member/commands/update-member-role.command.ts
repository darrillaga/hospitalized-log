import { PatientRole } from "@prisma/client";
import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError, ForbiddenError } from "@/lib/modules/core/errors";
import { getServerTranslations } from "@/lib/i18n";
import { memberRepository } from "../repositories/member.repository";
import { UpdateMemberRoleInput, MemberOutput } from "../dto/member.dto";

const t = getServerTranslations("Members");

export async function updateMemberRoleCommand(
  input: UpdateMemberRoleInput,
  _context: CommandContext
): Promise<MemberOutput> {
  const member = await memberRepository.findById(input.memberId, input.patientId);
  if (!member) {
    throw new NotFoundError(t("errorMemberNotFound"));
  }

  // Prevent demoting the last OWNER
  if (member.role === "OWNER") {
    const ownerCount = await memberRepository.countOwners(input.patientId);
    if (ownerCount <= 1) {
      throw new ForbiddenError(t("errorLastAdminRoleChange"));
    }
  }

  const updated = await memberRepository.updateRole(input.memberId, input.role as PatientRole);

  return {
    id: updated.id,
    userId: updated.user.id,
    name: updated.user.name,
    email: updated.user.email,
    image: updated.user.image,
    role: updated.role,
    createdAt: updated.createdAt,
  };
}
