import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError } from "@/lib/modules/core/errors";
import { questionRepository } from "../repositories/question.repository";
import { GetQuestionInput } from "../dto/question.dto";

export async function getQuestionCommand(
  input: GetQuestionInput,
  _context: CommandContext
) {
  const question = await questionRepository.findById(input.id);
  if (!question) {
    throw new NotFoundError("Question not found");
  }

  return question;
}
