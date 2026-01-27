import { TimelineEvent } from "../dto/timeline.dto";

// Type definitions for the raw data from Prisma
interface RawNote {
  id: string;
  content: string;
  type: string;
  createdAt: Date;
  author: { name: string | null; image: string | null };
}

interface RawRound {
  id: string;
  doctorName: string;
  specialty: string | null;
  notes: string;
  scheduledAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  createdBy: { name: string | null; image: string | null };
}

interface RawMedicationLog {
  id: string;
  notes: string | null;
  administeredAt: Date;
  medication: { name: string; dosage: string; frequency: string };
  administeredByUser: { name: string | null; image: string | null };
}

interface RawVital {
  id: string;
  type: string;
  value: string;
  unit: string;
  notes: string | null;
  recordedAt: Date;
  recordedByUser: { name: string | null; image: string | null };
}

interface RawVisitor {
  id: string;
  name: string;
  relationship: string | null;
  notes: string | null;
  visitedAt: Date;
  leftAt: Date | null;
  loggedByUser: { name: string | null; image: string | null };
}

interface RawQuestion {
  id: string;
  content: string;
  status: string;
  priority: string;
  createdAt: Date;
  createdBy: { name: string | null; image: string | null };
}

const vitalNames: Record<string, string> = {
  BLOOD_PRESSURE: "Presión arterial",
  TEMPERATURE: "Temperatura",
  OXYGEN: "Saturación O2",
  HEART_RATE: "Frecuencia cardíaca",
  PAIN_LEVEL: "Nivel de dolor",
};

const statusNames: Record<string, string> = {
  PENDING: "Pendiente",
  ASKED: "Preguntada",
  ANSWERED: "Respondida",
};

export function transformNotes(notes: RawNote[]): TimelineEvent[] {
  return notes.map((note) => ({
    id: note.id,
    type: "note" as const,
    title: "Nota",
    description: note.content,
    timestamp: note.createdAt.toISOString(),
    author: note.author,
    isVoice: note.type === "VOICE",
  }));
}

export function transformRounds(rounds: RawRound[]): TimelineEvent[] {
  return rounds.map((round) => ({
    id: round.id,
    type: "round" as const,
    title: round.completedAt ? "Ronda completada" : "Ronda programada",
    description: round.notes,
    timestamp: (round.completedAt ?? round.scheduledAt ?? round.createdAt).toISOString(),
    author: round.createdBy,
    metadata: {
      "Médico": round.doctorName,
      ...(round.specialty ? { Especialidad: round.specialty } : {}),
    },
  }));
}

export function transformMedicationLogs(logs: RawMedicationLog[]): TimelineEvent[] {
  return logs.map((log) => ({
    id: log.id,
    type: "medication" as const,
    title: `Medicamento administrado: ${log.medication.name}`,
    description: log.notes ?? `Dosis: ${log.medication.dosage}`,
    timestamp: log.administeredAt.toISOString(),
    author: log.administeredByUser,
    metadata: {
      Dosis: log.medication.dosage,
      Frecuencia: log.medication.frequency,
    },
  }));
}

export function transformVitals(vitals: RawVital[]): TimelineEvent[] {
  return vitals.map((vital) => ({
    id: vital.id,
    type: "vital" as const,
    title: vitalNames[vital.type] ?? vital.type,
    description: vital.notes ?? `${vital.value} ${vital.unit}`,
    timestamp: vital.recordedAt.toISOString(),
    author: vital.recordedByUser,
    metadata: {
      Valor: `${vital.value} ${vital.unit}`,
    },
  }));
}

export function transformVisitors(visitors: RawVisitor[]): TimelineEvent[] {
  return visitors.map((visitor) => ({
    id: visitor.id,
    type: "visitor" as const,
    title: `Visita: ${visitor.name}`,
    description: visitor.notes ?? `Relación: ${visitor.relationship ?? "No especificada"}`,
    timestamp: visitor.visitedAt.toISOString(),
    author: visitor.loggedByUser,
    metadata: {
      ...(visitor.relationship ? { "Relación": visitor.relationship } : {}),
      ...(visitor.leftAt ? { Salida: new Date(visitor.leftAt).toLocaleTimeString("es") } : {}),
    },
  }));
}

export function transformQuestions(questions: RawQuestion[]): TimelineEvent[] {
  return questions.map((question) => ({
    id: question.id,
    type: "question" as const,
    title: `Pregunta ${statusNames[question.status] ?? question.status}`,
    description: question.content,
    timestamp: question.createdAt.toISOString(),
    author: question.createdBy,
    metadata: {
      Estado: statusNames[question.status] ?? question.status,
      Prioridad: question.priority,
    },
  }));
}
