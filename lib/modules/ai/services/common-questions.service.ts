import { prisma } from "@/lib/db";
import { StructuredAnswerResponse } from "@/lib/ai/openai";

interface CommonQuestionPattern {
  keywords: string[];
  handler: (patientId: string) => Promise<StructuredAnswerResponse | null>;
}

/**
 * Normalize text by removing accents and converting to lowercase
 */
function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Check if normalized question matches any of the keywords
 */
function matchesPattern(normalizedQuestion: string, keywords: string[]): boolean {
  return keywords.some((kw) => normalizedQuestion.includes(kw));
}

const patterns: CommonQuestionPattern[] = [
  {
    keywords: [
      "dias hospitalizado",
      "cuanto tiempo",
      "cuantos dias",
      "tiempo internado",
      "dias internado",
    ],
    handler: async (patientId: string): Promise<StructuredAnswerResponse | null> => {
      const patient = await prisma.patient.findUnique({
        where: { id: patientId },
        select: { name: true, admissionDate: true },
      });
      if (!patient) return null;

      const days = Math.floor(
        (Date.now() - patient.admissionDate.getTime()) / (1000 * 60 * 60 * 24)
      );

      return {
        answer: `${patient.name} lleva ${days} día${days !== 1 ? "s" : ""} hospitalizado/a (desde el ${patient.admissionDate.toLocaleDateString("es")}).`,
        citations: [],
        confidence: "high",
      };
    },
  },
  {
    keywords: ["medicamento", "medicacion", "que toma", "medicinas", "farmacos"],
    handler: async (patientId: string): Promise<StructuredAnswerResponse | null> => {
      const medications = await prisma.medication.findMany({
        where: { patientId, active: true },
        select: { name: true, dosage: true, frequency: true },
      });

      if (medications.length === 0) {
        return {
          answer: "No hay medicamentos activos registrados para este paciente.",
          citations: [],
          confidence: "high",
        };
      }

      const medList = medications.map((m) => `- ${m.name} ${m.dosage} (${m.frequency})`).join("\n");

      return {
        answer: `Medicamentos activos actuales:\n${medList}`,
        citations: [],
        confidence: "high",
      };
    },
  },
  {
    keywords: ["signos vitales", "presion", "temperatura", "vitales", "pulso", "oxigeno"],
    handler: async (patientId: string): Promise<StructuredAnswerResponse | null> => {
      const vitals = await prisma.vitalSign.findMany({
        where: { patientId },
        orderBy: { recordedAt: "desc" },
        take: 5,
        select: { type: true, value: true, unit: true, recordedAt: true },
      });

      if (vitals.length === 0) {
        return {
          answer: "No hay signos vitales registrados para este paciente.",
          citations: [],
          confidence: "high",
        };
      }

      const vitalList = vitals
        .map(
          (v) =>
            `- ${v.type}: ${v.value} ${v.unit} (${v.recordedAt.toLocaleDateString("es")} ${v.recordedAt.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })})`
        )
        .join("\n");

      return {
        answer: `Últimos signos vitales registrados:\n${vitalList}`,
        citations: [],
        confidence: "high",
      };
    },
  },
  {
    keywords: ["habitacion", "cuarto", "piso", "numero de cuarto"],
    handler: async (patientId: string): Promise<StructuredAnswerResponse | null> => {
      const patient = await prisma.patient.findUnique({
        where: { id: patientId },
        select: { name: true, roomNumber: true, floor: true },
      });
      if (!patient) return null;

      const parts: string[] = [];
      if (patient.roomNumber) parts.push(`Habitación: ${patient.roomNumber}`);
      if (patient.floor) parts.push(`Piso: ${patient.floor}`);

      if (parts.length === 0) {
        return {
          answer: "No hay información de habitación registrada para este paciente.",
          citations: [],
          confidence: "high",
        };
      }

      return {
        answer: `${patient.name} se encuentra en: ${parts.join(", ")}.`,
        citations: [],
        confidence: "high",
      };
    },
  },
  {
    keywords: ["hospital", "clinica", "centro medico", "donde esta internado"],
    handler: async (patientId: string): Promise<StructuredAnswerResponse | null> => {
      const patient = await prisma.patient.findUnique({
        where: { id: patientId },
        select: { name: true, hospital: true },
      });
      if (!patient) return null;

      return {
        answer: `${patient.name} está en: ${patient.hospital}.`,
        citations: [],
        confidence: "high",
      };
    },
  },
  {
    keywords: ["proxima ronda", "ronda medica", "siguiente ronda", "cuando viene el doctor"],
    handler: async (patientId: string): Promise<StructuredAnswerResponse | null> => {
      const now = new Date();
      const nextRound = await prisma.medicalRound.findFirst({
        where: {
          patientId,
          scheduledAt: { gt: now },
          completedAt: null,
        },
        orderBy: { scheduledAt: "asc" },
        select: { doctorName: true, specialty: true, scheduledAt: true },
      });

      if (!nextRound || !nextRound.scheduledAt) {
        return {
          answer: "No hay rondas médicas programadas próximamente.",
          citations: [],
          confidence: "high",
        };
      }

      return {
        answer: `La próxima ronda médica está programada para el ${nextRound.scheduledAt.toLocaleDateString("es")} a las ${nextRound.scheduledAt.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })} con ${nextRound.doctorName}${nextRound.specialty ? ` (${nextRound.specialty})` : ""}.`,
        citations: [],
        confidence: "high",
      };
    },
  },
];

/**
 * Try to answer a common factual question directly from the DB.
 * Returns null if the question doesn't match any known pattern.
 */
export async function tryCommonQuestion(
  question: string,
  patientId: string
): Promise<StructuredAnswerResponse | null> {
  const normalized = normalizeText(question);

  for (const pattern of patterns) {
    if (matchesPattern(normalized, pattern.keywords)) {
      return pattern.handler(patientId);
    }
  }

  return null;
}
