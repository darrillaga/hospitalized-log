import { CommandContext } from "@/lib/modules/core/types/context";
import { visitorRepository } from "../repositories/visitor.repository";
import { CreateVisitorInput } from "../dto/visitor.dto";

export async function createVisitorCommand(
  input: CreateVisitorInput,
  context: CommandContext
) {
  const visitor = await visitorRepository.create({
    patientId: input.patientId,
    name: input.name,
    relationship: input.relationship,
    visitedAt: input.visitedAt ? new Date(input.visitedAt) : new Date(),
    notes: input.notes,
    loggedBy: context.user!.id,
  });

  return visitor;
}
