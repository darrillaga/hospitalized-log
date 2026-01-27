import { CommandContext } from "@/lib/modules/core/types/context";
import { InternalError } from "@/lib/modules/core/errors";
import { generateDailyRecap } from "@/lib/ai/openai";
import { gatherDayEvents } from "../services/patient-context.service";
import { GenerateRecapInput } from "../dto/ai.dto";

export async function generateRecapCommand(
  input: GenerateRecapInput,
  _context: CommandContext
) {
  const targetDate = input.date ? new Date(input.date) : new Date();
  const events = await gatherDayEvents(input.patientId, targetDate);

  if (events.length === 0) {
    return {
      recap: null,
      message: "No hay eventos para esta fecha",
      date: targetDate.toISOString(),
    };
  }

  const recap = await generateDailyRecap(events);

  if (!recap) {
    throw new InternalError("No se pudo generar el resumen");
  }

  return {
    recap,
    eventCount: events.length,
    date: targetDate.toISOString(),
  };
}
