import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser, unauthorized, badRequest, serverError } from "@/lib/api-utils";

interface TimelineEvent {
  id: string;
  type: "note" | "round" | "medication" | "vital" | "visitor" | "question";
  title: string;
  description: string;
  timestamp: string;
  author?: {
    name: string | null;
    image: string | null;
  };
  metadata?: Record<string, string>;
  isVoice?: boolean;
}

// GET /api/timeline - Get timeline events for a patient
export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorized();

    const searchParams = request.nextUrl.searchParams;
    const patientId = searchParams.get("patientId");
    const type = searchParams.get("type");
    const page = parseInt(searchParams.get("page") ?? "1");
    const limit = parseInt(searchParams.get("limit") ?? "50");

    if (!patientId) {
      return badRequest("patientId is required");
    }

    const events: TimelineEvent[] = [];

    // Fetch all event types in parallel
    const [notes, rounds, medications, vitals, visitors, questions] = await Promise.all([
      !type || type === "note"
        ? prisma.note.findMany({
            where: { patientId },
            orderBy: { createdAt: "desc" },
            include: { author: { select: { name: true, image: true } } },
          })
        : [],
      !type || type === "round"
        ? prisma.medicalRound.findMany({
            where: { patientId },
            orderBy: { createdAt: "desc" },
            include: { createdBy: { select: { name: true, image: true } } },
          })
        : [],
      !type || type === "medication"
        ? prisma.medicationLog.findMany({
            where: { medication: { patientId } },
            orderBy: { administeredAt: "desc" },
            include: {
              medication: true,
              administeredByUser: { select: { name: true, image: true } },
            },
          })
        : [],
      !type || type === "vital"
        ? prisma.vitalSign.findMany({
            where: { patientId },
            orderBy: { recordedAt: "desc" },
            include: { recordedByUser: { select: { name: true, image: true } } },
          })
        : [],
      !type || type === "visitor"
        ? prisma.visitor.findMany({
            where: { patientId },
            orderBy: { visitedAt: "desc" },
            include: { loggedByUser: { select: { name: true, image: true } } },
          })
        : [],
      !type || type === "question"
        ? prisma.question.findMany({
            where: { patientId },
            orderBy: { createdAt: "desc" },
            include: { createdBy: { select: { name: true, image: true } } },
          })
        : [],
    ]);

    // Transform notes
    for (const note of notes) {
      events.push({
        id: note.id,
        type: "note",
        title: "Nota",
        description: note.content,
        timestamp: note.createdAt.toISOString(),
        author: note.author,
        isVoice: note.type === "VOICE",
      });
    }

    // Transform rounds
    for (const round of rounds) {
      events.push({
        id: round.id,
        type: "round",
        title: round.completedAt ? "Ronda completada" : "Ronda programada",
        description: round.notes,
        timestamp: (round.completedAt ?? round.scheduledAt ?? round.createdAt).toISOString(),
        author: round.createdBy,
        metadata: {
          Médico: round.doctorName,
          ...(round.specialty ? { Especialidad: round.specialty } : {}),
        },
      });
    }

    // Transform medication logs
    for (const log of medications) {
      events.push({
        id: log.id,
        type: "medication",
        title: `Medicamento administrado: ${log.medication.name}`,
        description: log.notes ?? `Dosis: ${log.medication.dosage}`,
        timestamp: log.administeredAt.toISOString(),
        author: log.administeredByUser,
        metadata: {
          Dosis: log.medication.dosage,
          Frecuencia: log.medication.frequency,
        },
      });
    }

    // Transform vitals
    for (const vital of vitals) {
      const vitalNames: Record<string, string> = {
        BLOOD_PRESSURE: "Presión arterial",
        TEMPERATURE: "Temperatura",
        OXYGEN: "Saturación O2",
        HEART_RATE: "Frecuencia cardíaca",
        PAIN_LEVEL: "Nivel de dolor",
      };
      events.push({
        id: vital.id,
        type: "vital",
        title: vitalNames[vital.type] ?? vital.type,
        description: vital.notes ?? `${vital.value} ${vital.unit}`,
        timestamp: vital.recordedAt.toISOString(),
        author: vital.recordedByUser,
        metadata: {
          Valor: `${vital.value} ${vital.unit}`,
        },
      });
    }

    // Transform visitors
    for (const visitor of visitors) {
      events.push({
        id: visitor.id,
        type: "visitor",
        title: `Visita: ${visitor.name}`,
        description: visitor.notes ?? `Relación: ${visitor.relationship ?? "No especificada"}`,
        timestamp: visitor.visitedAt.toISOString(),
        author: visitor.loggedByUser,
        metadata: {
          ...(visitor.relationship ? { Relación: visitor.relationship } : {}),
          ...(visitor.leftAt ? { Salida: new Date(visitor.leftAt).toLocaleTimeString("es") } : {}),
        },
      });
    }

    // Transform questions
    for (const question of questions) {
      const statusNames: Record<string, string> = {
        PENDING: "Pendiente",
        ASKED: "Preguntada",
        ANSWERED: "Respondida",
      };
      events.push({
        id: question.id,
        type: "question",
        title: `Pregunta ${statusNames[question.status]}`,
        description: question.content,
        timestamp: question.createdAt.toISOString(),
        author: question.createdBy,
        metadata: {
          Estado: statusNames[question.status] ?? question.status,
          Prioridad: question.priority,
        },
      });
    }

    // Sort by timestamp descending
    events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    // Paginate
    const skip = (page - 1) * limit;
    const paginatedEvents = events.slice(skip, skip + limit);

    return NextResponse.json({
      events: paginatedEvents,
      pagination: {
        page,
        limit,
        total: events.length,
        totalPages: Math.ceil(events.length / limit),
      },
    });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to fetch timeline");
  }
}
