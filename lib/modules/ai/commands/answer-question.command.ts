import { CommandContext } from "@/lib/modules/core/types/context";
import { InternalError } from "@/lib/modules/core/errors";
import { answerPatientQuestion } from "@/lib/ai/openai";
import { gatherPatientContext } from "../services/patient-context.service";
import { tryCommonQuestion } from "../services/common-questions.service";
import { AnswerQuestionInput } from "../dto/ai.dto";

export async function answerQuestionCommand(
  input: AnswerQuestionInput,
  _context: CommandContext
) {
  // Try to answer common factual questions directly from DB
  const commonAnswer = await tryCommonQuestion(input.question, input.patientId);
  if (commonAnswer) {
    return commonAnswer;
  }

  const context = await gatherPatientContext(input.patientId);

  const result = await answerPatientQuestion(input.question, context);

  if (!result) {
    throw new InternalError("No se pudo procesar la pregunta. Intenta de nuevo.");
  }

  return result;
}
