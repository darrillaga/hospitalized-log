import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError } from "@/lib/modules/core/errors";
import { questionRepository } from "../repositories/question.repository";
import { DeleteQuestionInput } from "../dto/question.dto";

export async function deleteQuestionCommand(
  input: DeleteQuestionInput,
  _context: CommandContext
) {
  const existing = await questionRepository.findById(input.id);
  if (!existing) {
    throw new NotFoundError("Question not found");
  }

  await questionRepository.delete(input.id);
  return { success: true };
}
