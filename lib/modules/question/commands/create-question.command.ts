import { CommandContext } from "@/lib/modules/core/types/context";
import { questionRepository } from "../repositories/question.repository";
import { CreateQuestionInput } from "../dto/question.dto";

export async function createQuestionCommand(
  input: CreateQuestionInput,
  context: CommandContext
) {
  const question = await questionRepository.create({
    patientId: input.patientId,
    content: input.content,
    category: input.category,
    priority: input.priority,
    createdById: context.user!.id,
  });

  return question;
}
