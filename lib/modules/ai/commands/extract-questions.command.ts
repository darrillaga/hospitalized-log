import { CommandContext } from "@/lib/modules/core/types/context";
import { prisma } from "@/lib/db";
import { extractQuestionsFromNotes } from "@/lib/ai/openai";
import { ExtractQuestionsInput } from "../dto/ai.dto";

export async function extractQuestionsCommand(
  input: ExtractQuestionsInput,
  context: CommandContext
) {
  const notes = await prisma.note.findMany({
    where: { patientId: input.patientId },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: { content: true, createdAt: true },
  });

  if (notes.length === 0) {
    return {
      questions: [],
      message: "No hay notas para analizar",
    };
  }

  const extractedQuestions = await extractQuestionsFromNotes(notes);

  if (extractedQuestions.length === 0) {
    return {
      questions: [],
      message: "No se encontraron preguntas relevantes",
    };
  }

  const createdQuestions = await Promise.all(
    extractedQuestions.map((questionText) =>
      prisma.question.create({
        data: {
          patientId: input.patientId,
          content: questionText,
          priority: "MEDIUM",
          status: "PENDING",
          createdById: context.user!.id,
          extractedByAI: true,
        },
      })
    )
  );

  return {
    questions: createdQuestions,
    message: `Se extrajeron ${createdQuestions.length} pregunta(s)`,
  };
}
