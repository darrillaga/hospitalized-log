import { CommandContext } from "@/lib/modules/core/types/context";
import { prisma } from "@/lib/db";
import { GetTimelineInput, TimelineEvent } from "../dto/timeline.dto";
import {
  transformNotes,
  transformRounds,
  transformMedicationLogs,
  transformVitals,
  transformVisitors,
  transformQuestions,
} from "../services/event-transformer.service";

export async function getTimelineCommand(
  input: GetTimelineInput,
  _context: CommandContext
) {
  const { patientId, type, page, limit } = input;

  // Fetch all event types in parallel
  const [notes, rounds, medications, vitals, visitors, questions] =
    await Promise.all([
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
            include: {
              recordedByUser: { select: { name: true, image: true } },
            },
          })
        : [],
      !type || type === "visitor"
        ? prisma.visitor.findMany({
            where: { patientId },
            orderBy: { visitedAt: "desc" },
            include: {
              loggedByUser: { select: { name: true, image: true } },
            },
          })
        : [],
      !type || type === "question"
        ? prisma.question.findMany({
            where: { patientId },
            orderBy: { createdAt: "desc" },
            include: {
              createdBy: { select: { name: true, image: true } },
            },
          })
        : [],
    ]);

  // Transform all events
  const events: TimelineEvent[] = [
    ...transformNotes(notes),
    ...transformRounds(rounds),
    ...transformMedicationLogs(medications),
    ...transformVitals(vitals),
    ...transformVisitors(visitors),
    ...transformQuestions(questions),
  ];

  // Sort by timestamp descending
  events.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  // Paginate
  const skip = (page - 1) * limit;
  const paginatedEvents = events.slice(skip, skip + limit);

  return {
    events: paginatedEvents,
    pagination: {
      page,
      limit,
      total: events.length,
      totalPages: Math.ceil(events.length / limit),
    },
  };
}
