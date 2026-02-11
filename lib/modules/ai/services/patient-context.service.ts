import { prisma } from "@/lib/db";

export interface PatientContextEntry {
  type: string;
  content: string;
  timestamp: Date;
}

export interface PatientDayEvent {
  type: string;
  title: string;
  description: string;
  timestamp: Date;
}

/**
 * Gathers context from all patient data sources for AI chat
 */
export async function gatherPatientContext(patientId: string): Promise<PatientContextEntry[]> {
  const [patient, notes, vitals, medications, rounds] = await Promise.all([
    prisma.patient.findUnique({
      where: { id: patientId },
      select: {
        name: true,
        hospital: true,
        admissionDate: true,
        roomNumber: true,
        floor: true,
      },
    }),
    prisma.note.findMany({
      where: { patientId },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { content: true, type: true, source: true, createdAt: true },
    }),
    prisma.vitalSign.findMany({
      where: { patientId },
      orderBy: { recordedAt: "desc" },
      take: 10,
      select: { type: true, value: true, unit: true, notes: true, recordedAt: true },
    }),
    prisma.medication.findMany({
      where: { patientId, active: true },
      select: { name: true, dosage: true, frequency: true },
    }),
    prisma.medicalRound.findMany({
      where: { patientId },
      orderBy: { scheduledAt: "desc" },
      take: 5,
      select: { doctorName: true, specialty: true, notes: true, scheduledAt: true },
    }),
  ]);

  const context: PatientContextEntry[] = [];

  if (patient) {
    const daysHospitalized = Math.floor(
      (Date.now() - patient.admissionDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    context.push({
      type: "Información del paciente",
      content: `Nombre: ${patient.name}, Hospital: ${patient.hospital}, Fecha de ingreso: ${patient.admissionDate.toLocaleDateString("es")}, Días hospitalizados: ${daysHospitalized}${patient.roomNumber ? `, Habitación: ${patient.roomNumber}` : ""}${patient.floor ? `, Piso: ${patient.floor}` : ""}`,
      timestamp: patient.admissionDate,
    });
  }

  notes.forEach((note) => {
    const type =
      note.source === "whatsapp"
        ? "Mensaje de WhatsApp importado"
        : `Nota (${note.type})`;
    context.push({
      type,
      content: note.content,
      timestamp: note.createdAt,
    });
  });

  vitals.forEach((vital) => {
    context.push({
      type: "Signo vital",
      content: `${vital.type}: ${vital.value} ${vital.unit}${vital.notes ? ` - ${vital.notes}` : ""}`,
      timestamp: vital.recordedAt,
    });
  });

  medications.forEach((med) => {
    context.push({
      type: "Medicamento activo",
      content: `${med.name} ${med.dosage} - ${med.frequency}`,
      timestamp: new Date(),
    });
  });

  rounds.forEach((round) => {
    context.push({
      type: "Ronda medica",
      content: `${round.doctorName} (${round.specialty ?? "General"})${round.notes ? `: ${round.notes}` : ""}`,
      timestamp: round.scheduledAt ?? new Date(),
    });
  });

  context.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

  return context;
}

/**
 * Gathers events for a specific day for recap generation
 */
export async function gatherDayEvents(
  patientId: string,
  targetDate: Date
): Promise<PatientDayEvent[]> {
  const startOfDay = new Date(targetDate);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(targetDate);
  endOfDay.setHours(23, 59, 59, 999);

  const [notes, vitals, medications, visitors, rounds] = await Promise.all([
    prisma.note.findMany({
      where: { patientId, createdAt: { gte: startOfDay, lte: endOfDay } },
      orderBy: { createdAt: "asc" },
      select: { content: true, type: true, source: true, createdAt: true },
    }),
    prisma.vitalSign.findMany({
      where: { patientId, recordedAt: { gte: startOfDay, lte: endOfDay } },
      orderBy: { recordedAt: "asc" },
      select: { type: true, value: true, unit: true, recordedAt: true },
    }),
    prisma.medicationLog.findMany({
      where: {
        medication: { patientId },
        administeredAt: { gte: startOfDay, lte: endOfDay },
      },
      include: { medication: { select: { name: true, dosage: true } } },
      orderBy: { administeredAt: "asc" },
    }),
    prisma.visitor.findMany({
      where: { patientId, visitedAt: { gte: startOfDay, lte: endOfDay } },
      orderBy: { visitedAt: "asc" },
      select: { name: true, relationship: true, visitedAt: true, leftAt: true },
    }),
    prisma.medicalRound.findMany({
      where: {
        patientId,
        OR: [
          { scheduledAt: { gte: startOfDay, lte: endOfDay } },
          { completedAt: { gte: startOfDay, lte: endOfDay } },
        ],
      },
      orderBy: { scheduledAt: "asc" },
      select: {
        doctorName: true,
        specialty: true,
        notes: true,
        scheduledAt: true,
        completedAt: true,
      },
    }),
  ]);

  const events: PatientDayEvent[] = [];

  notes.forEach((note) => {
    events.push({
      type: note.source === "whatsapp" ? "WhatsApp" : "Nota",
      title: note.source === "whatsapp" ? "Mensaje importado" : note.type,
      description: note.content,
      timestamp: note.createdAt,
    });
  });

  vitals.forEach((vital) => {
    events.push({
      type: "Signo vital",
      title: vital.type,
      description: `${vital.value} ${vital.unit}`,
      timestamp: vital.recordedAt,
    });
  });

  medications.forEach((log) => {
    events.push({
      type: "Medicamento",
      title: log.medication.name,
      description: `${log.medication.dosage}${log.notes ? ` - ${log.notes}` : ""}`,
      timestamp: log.administeredAt,
    });
  });

  visitors.forEach((visitor) => {
    const duration = visitor.leftAt
      ? ` (salió: ${visitor.leftAt.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })})`
      : " (aún presente)";
    events.push({
      type: "Visita",
      title: visitor.name,
      description: `${visitor.relationship ?? "Visitante"}${duration}`,
      timestamp: visitor.visitedAt,
    });
  });

  rounds.forEach((round) => {
    events.push({
      type: "Ronda medica",
      title: round.doctorName,
      description: `${round.specialty ?? "General"}${round.notes ? `: ${round.notes}` : ""}`,
      timestamp: round.completedAt ?? round.scheduledAt ?? new Date(),
    });
  });

  events.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

  return events;
}
