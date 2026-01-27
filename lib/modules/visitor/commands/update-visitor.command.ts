import { CommandContext } from "@/lib/modules/core/types/context";
import { NotFoundError } from "@/lib/modules/core/errors";
import { visitorRepository } from "../repositories/visitor.repository";
import { UpdateVisitorInput } from "../dto/visitor.dto";

export async function updateVisitorCommand(
  input: UpdateVisitorInput,
  _context: CommandContext
) {
  const existing = await visitorRepository.findById(input.id);
  if (!existing) {
    throw new NotFoundError("Visitor not found");
  }

  const { id, leftAt, ...rest } = input;
  const visitor = await visitorRepository.update(id, {
    ...rest,
    ...(leftAt !== undefined && { leftAt: leftAt ? new Date(leftAt) : null }),
  });

  return visitor;
}
