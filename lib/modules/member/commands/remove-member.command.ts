import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError, ForbiddenError } from "@/lib/modules/core/errors";
import { memberRepository } from "../repositories/member.repository";
import { RemoveMemberInput, RemoveMemberOutput } from "../dto/member.dto";

export async function removeMemberCommand(
  input: RemoveMemberInput,
  _context: CommandContext
): Promise<RemoveMemberOutput> {
  const member = await memberRepository.findById(input.memberId, input.patientId);
  if (!member) {
    throw new NotFoundError("Miembro no encontrado.");
  }

  // Prevent removing the last OWNER
  if (member.role === "OWNER") {
    const ownerCount = await memberRepository.countOwners(input.patientId);
    if (ownerCount <= 1) {
      throw new ForbiddenError(
        "No se puede eliminar al último propietario."
      );
    }
  }

  await memberRepository.delete(input.memberId);

  return { success: true };
}
