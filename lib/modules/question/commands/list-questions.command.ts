import { CommandContext } from "@/lib/modules/core/types/context";
import { questionRepository } from "../repositories/question.repository";
import { ListQuestionsInput } from "../dto/question.dto";

export async function listQuestionsCommand(
  input: ListQuestionsInput,
  _context: CommandContext
) {
  const questions = await questionRepository.findMany({
    patientId: input.patientId,
    status: input.status,
  });

  return { questions };
}
