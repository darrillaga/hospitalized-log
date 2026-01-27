import { CommandContext } from "@/lib/modules/core/types/context";
import { ForbiddenError, InternalError } from "@/lib/modules/core/errors";
import { hasFeature } from "@/lib/feature-flags";
import { analyzeMedicationImage } from "@/lib/ai/openai";
import { medicationRepository } from "../repositories/medication.repository";
import { AnalyzeMedicationImageInput } from "../dto/medication.dto";

export async function analyzeMedicationImageCommand(
  input: AnalyzeMedicationImageInput,
  context: CommandContext
) {
  if (!context.user) {
    throw new ForbiddenError("Authentication required");
  }

  const hasAiFeature = await hasFeature(context.user.id, "aiMedicationAnalysis");
  if (!hasAiFeature) {
    throw new ForbiddenError(
      "La función de análisis de medicamentos con IA requiere una suscripción premium"
    );
  }

  const medications = await medicationRepository.findMany({
    patientId: input.patientId,
    activeOnly: true,
  });

  const existingMedications = medications.map((m) => ({
    name: m.name,
    dosage: m.dosage,
  }));

  const analysis = await analyzeMedicationImage(input.imageUrl, existingMedications);

  if (!analysis) {
    throw new InternalError("No se pudo analizar la imagen del medicamento");
  }

  return analysis;
}
