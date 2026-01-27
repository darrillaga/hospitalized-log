import { CommandContext } from "@/lib/modules/core/types/context";
import { memberRepository } from "../repositories/member.repository";
import { SearchUsersInput, SearchUsersOutput } from "../dto/member.dto";

export async function searchUsersCommand(
  input: SearchUsersInput,
  _context: CommandContext
): Promise<SearchUsersOutput> {
  const users = await memberRepository.searchUsers(input.q, input.patientId);

  return { users };
}
