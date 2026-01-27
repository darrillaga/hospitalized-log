import { CommandContext } from "@/lib/modules/core/types/context";
import { memberRepository } from "../repositories/member.repository";
import { ListMembersInput, ListMembersOutput } from "../dto/member.dto";

export async function listMembersCommand(
  input: ListMembersInput,
  _context: CommandContext
): Promise<ListMembersOutput> {
  const records = await memberRepository.findByPatientId(input.patientId);

  const members = records.map((record) => ({
    id: record.id,
    userId: record.user.id,
    name: record.user.name,
    email: record.user.email,
    image: record.user.image,
    role: record.role,
    createdAt: record.createdAt,
  }));

  return { members };
}
