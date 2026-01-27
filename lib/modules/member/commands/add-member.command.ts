import { prisma } from "@/lib/db";
import { PatientRole } from "@prisma/client";
import { CommandContext } from "@/lib/modules/core/types/context";
import { ConflictError, ForbiddenError } from "@/lib/modules/core/errors";
import { canAddMember } from "@/lib/feature-flags";
import { getServerTranslations } from "@/lib/i18n";
import { memberRepository } from "../repositories/member.repository";
import { AddMemberInput, AddMemberOutput } from "../dto/member.dto";

const t = getServerTranslations("Members");

export async function addMemberCommand(
  input: AddMemberInput,
  context: CommandContext
): Promise<AddMemberOutput> {
  const userId = context.user!.id;

  // Check member limits
  const limits = await canAddMember(userId, input.patientId);
  if (!limits.canAdd) {
    throw new ForbiddenError(t("errorMemberLimitReached", { max: limits.maxAllowed }));
  }

  // Check if already a member
  const alreadyMember = await memberRepository.existsByEmail(input.email, input.patientId);
  if (alreadyMember) {
    throw new ConflictError(t("errorAlreadyMember"));
  }

  // Check if user exists
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (existingUser) {
    // User exists — create UserPatient immediately
    const record = await memberRepository.create({
      userId: existingUser.id,
      patientId: input.patientId,
      role: input.role as PatientRole,
    });

    return {
      id: record.id,
      userId: record.user.id,
      name: record.user.name,
      email: record.user.email,
      image: record.user.image,
      role: record.role,
      createdAt: record.createdAt,
      status: "active",
    };
  }

  // User does not exist — create whitelist entry with invitation
  await prisma.whitelistEntry.upsert({
    where: { email: input.email },
    update: {
      approved: true,
      invitedForPatientId: input.patientId,
      invitedRole: input.role as PatientRole,
      invitedByUserId: userId,
    },
    create: {
      email: input.email,
      approved: true,
      invitedForPatientId: input.patientId,
      invitedRole: input.role as PatientRole,
      invitedByUserId: userId,
    },
  });

  return {
    id: "",
    userId: "",
    name: null,
    email: input.email,
    image: null,
    role: input.role,
    createdAt: new Date(),
    status: "invited",
  };
}
