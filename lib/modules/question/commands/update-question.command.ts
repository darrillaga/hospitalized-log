import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError } from "@/lib/modules/core/errors";
import { questionRepository } from "../repositories/question.repository";
import { UpdateQuestionInput } from "../dto/question.dto";

export async function updateQuestionCommand(
  input: UpdateQuestionInput,
  context: CommandContext
) {
  const existing = await questionRepository.findById(input.id);
  if (!existing) {
    throw new NotFoundError("Question not found");
  }

  const { id, content, category, priority, status, answer } = input;

  // If status is changing to ANSWERED and there's an answer, record who answered
  const isAnswering = status === "ANSWERED" && answer;

  const question = await questionRepository.update(id, {
    ...(content !== undefined && { content }),
    ...(category !== undefined && { category }),
    ...(priority !== undefined && { priority }),
    ...(status !== undefined && { status }),
    ...(answer !== undefined && { answer }),
    ...(isAnswering && {
      answeredById: context.user!.id,
      answeredAt: new Date(),
    }),
  });

  return question;
}
